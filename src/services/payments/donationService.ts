import crypto from "crypto";
import dayjs from "dayjs";
import {PaymentGateway} from "@prisma/client";
import {prisma} from "../../../prisma/prisma";
import {getPlatformSettings} from "@/services/settingsService";
import {getRazorpay} from "@/services/payments/razorpayService";
import {getCcavenue} from "@/services/payments/ccavenueService";
import {notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {logAudit} from "@/services/auditService";
import {sendDonationMessages} from "@/services/messaging/donationMessages";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";
import {OPERATOR} from "@/data/Operator";

export const PLATFORM_DONATION_LABEL = `NearBlood (an initiative of ${OPERATOR.name})`;

export const GATEWAY_LABELS: Record<PaymentGateway, string> = {RAZORPAY: "Razorpay", CCAVENUE: "CCAvenue"};

// All money in paise. The payer pays amount + processing charge; the amount is split platform fee / NGO share.
export function calculateDonation({amountRupees, processingFeePercent, platformFeePercent}: {amountRupees: number; processingFeePercent: number; platformFeePercent: number}) {
	const amountPaise = Math.round(amountRupees * 100);
	const processingFeePaise = Math.round((amountPaise * processingFeePercent) / 100);
	const platformFeeBps = Math.round(platformFeePercent * 100);
	const platformFeePaise = Math.round((amountPaise * platformFeeBps) / 10000);

	return {
		amountPaise,
		processingFeePaise,
		totalPaise: amountPaise + processingFeePaise,
		platformFeeBps,
		platformFeePaise,
		ngoAmountPaise: amountPaise - platformFeePaise,
	};
}

export function formatRupees(paise: number) {
	return `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2})}`;
}

export async function generateReceiptNumber() {
	for (let attempt = 0; attempt < 5; attempt++) {
		const candidate = `NBD-${dayjs().format("YYMMDD")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
		const exists = await prisma.donation.findUnique({where: {receiptNumber: candidate}, select: {id: true}});
		if (!exists) return candidate;
	}
	throw new Error("Could not create a receipt number");
}

// Gateways the payer can choose from, with the processing charge each adds
export async function getAvailableGateways() {
	const [razorpay, ccavenue] = await Promise.all([getRazorpay(), getCcavenue()]);
	const gateways: {key: PaymentGateway; label: string; processingFeePercent: number}[] = [];
	if (razorpay.ready) gateways.push({key: "RAZORPAY", label: "UPI, cards, net banking (Razorpay)", processingFeePercent: razorpay.config.processingFeePercent});
	if (ccavenue.ready) gateways.push({key: "CCAVENUE", label: "UPI, cards, net banking, wallets (CCAvenue)", processingFeePercent: ccavenue.config.processingFeePercent});
	return gateways;
}

// NGOs on this request that can receive money: current terms accepted and bank account verified.
// A reviewer's demo request (see services/reviewerService.ts) offers every approved NGO instead.
export async function getDonatableNgos(requestId: string) {
	const ngoSelect = {id: true, name: true, address: true, termsVersion: true, BankAccount: {select: {status: true}}} as const;
	const [request, settings] = await Promise.all([prisma.request.findUnique({where: {id: requestId}, select: {notes: true}}), getPlatformSettings()]);
	const organisations =
		request?.notes === DEMO_REQUEST_MARKER
			? await prisma.organisation.findMany({where: {approvedAt: {not: null}}, orderBy: {name: "asc"}, select: ngoSelect})
			: (await prisma.requestDonors.findMany({where: {requestId}, select: {Organisation: {select: ngoSelect}}})).map((row) => row.Organisation);

	const byId = new Map<string, {id: string; name: string | null; address: string | null; canReceive: boolean; isPlatform: boolean}>();
	for (const Organisation of organisations) {
		if (!Organisation || byId.has(Organisation.id)) continue;
		byId.set(Organisation.id, {
			id: Organisation.id,
			name: Organisation.name,
			address: Organisation.address,
			canReceive: Organisation.termsVersion === settings.ngoTermsVersion && Organisation.BankAccount?.status === "VERIFIED",
			isPlatform: false,
		});
	}

	// An NGO that can't receive money yet: offer NearBlood itself, so the requester can still give
	const platformId = settings.platformOrganisationId;
	const someoneCantReceive = byId.size === 0 || [...byId.values()].some((ngo) => !ngo.canReceive);
	if (platformId && someoneCantReceive && !byId.get(platformId)?.canReceive) {
		const platform = await prisma.organisation.findFirst({where: {id: platformId, approvedAt: {not: null}}, select: {id: true}});
		if (platform) byId.set(platform.id, {id: platform.id, name: PLATFORM_DONATION_LABEL, address: null, canReceive: true, isPlatform: true});
	}
	return [...byId.values()];
}

// A request can receive thank-you donations once it's closed
export async function getClosedRequestForUser(requestId: string, userId: string) {
	const request = await prisma.request.findFirst({
		where: {id: requestId, userId},
		select: {id: true, patientName: true, hospital: true, bloodGroup: true, units: true, RequestActivity: {select: {activity: true}, orderBy: {createdAt: "desc"}, take: 1}},
	});
	if (!request) return null;
	return {...request, isClosed: request.RequestActivity[0]?.activity === "REQUEST_CLOSED"};
}

// Idempotent: whichever of checkout callback / webhook / CCAvenue response arrives first marks it paid
export async function markDonationSucceeded(donationId: string, {gatewayPaymentId, gatewayFeePaise}: {gatewayPaymentId: string; gatewayFeePaise?: number | null}) {
	const result = await prisma.donation.updateMany({
		where: {id: donationId, status: {in: ["CREATED", "PENDING", "FAILED"]}},
		data: {status: "SUCCESS", gatewayPaymentId, paidAt: new Date(), failureReason: null, ...(gatewayFeePaise != null ? {gatewayFeePaise} : {})},
	});

	if (gatewayFeePaise != null && result.count === 0) {
		// Already marked paid by another path: still record the gateway's fee when the webhook brings it
		await prisma.donation.updateMany({where: {id: donationId, gatewayFeePaise: null}, data: {gatewayFeePaise}});
	}

	if (result.count === 0) return false;

	const donation = await prisma.donation.findUnique({
		where: {id: donationId},
		select: {id: true, receiptNumber: true, amountPaise: true, ngoAmountPaise: true, totalPaise: true, requestId: true, organisationId: true, userId: true, payerName: true, payerPhone: true, payerEmail: true, message: true, Organisation: {select: {name: true}}},
	});
	if (!donation) return false;

	await Promise.all([
		notifyUsers([donation.userId], {type: "DONATION_SUCCESS", title: `Thank you! ${formatRupees(donation.amountPaise)} donated`, message: `Receipt ${donation.receiptNumber} for your donation to ${donation.Organisation.name}.`, link: `/user/donations/${donation.id}`}),
		notifyOrganisation(donation.organisationId, {
			type: "DONATION_RECEIVED",
			title: `New donation: ${formatRupees(donation.ngoAmountPaise || donation.amountPaise)}`,
			message: `${donation.payerName ?? "A requester"} thanked you for fulfilling request ${donation.requestId}.${donation.message ? ` "${donation.message}"` : ""}`,
			link: "/ngo/donations",
		}),
		logAudit(null, {action: "DONATION_SUCCEEDED", entityType: "Donation", entityId: donation.id, summary: `${donation.receiptNumber}: ${formatRupees(donation.totalPaise)} paid to ${donation.Organisation.name} for request ${donation.requestId}`}),
		sendDonationMessages(donation.id),
	]);

	return true;
}

export async function markDonationFailed(donationId: string, reason: string) {
	await prisma.donation.updateMany({where: {id: donationId, status: {in: ["CREATED", "PENDING"]}}, data: {status: "FAILED", failureReason: reason.slice(0, 300)}});
}
