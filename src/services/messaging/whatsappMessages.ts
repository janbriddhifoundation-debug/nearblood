import dayjs from "dayjs";
import {prisma} from "../../../prisma/prisma";
import {sendWhatsapp} from "@/services/messaging/whatsappService";

// One function per WhatsApp event. Only people who agreed to WhatsApp messages are contacted:
// requesters/donors via User.whatsappOptIn, NGOs via Organisation.whatsappOptIn (to their contact person's phone).
// Body variable order must match the approved templates (doc/WHATSAPP_TEMPLATES.md). Never throw.

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

async function getNgoWhatsapp(organisationId: string) {
	const organisation = await prisma.organisation.findUnique({
		where: {id: organisationId},
		select: {name: true, whatsappOptIn: true, OrganisationContact: {select: {phone: true, name: true}, take: 1}},
	});
	return {
		name: organisation?.name ?? "the NGO",
		contactPhone: organisation?.OrganisationContact[0]?.phone ?? null,
		// Only message the NGO when it opted in
		whatsappOptIn: !!organisation?.whatsappOptIn,
		phoneIfOptedIn: organisation?.whatsappOptIn ? (organisation.OrganisationContact[0]?.phone ?? null) : null,
	};
}

const NO_CONSENT = "Hasn't agreed to WhatsApp messages";
const NGO_OFF = "NGO hasn't switched on WhatsApp messages";

async function safely(task: () => Promise<unknown>) {
	try {
		await task();
	} catch (error) {
		console.error("WhatsApp message failed:", error);
	}
}

// Both templates tell people to call the NGO, so they carry its phone number: only call this when the NGO agreed to share it for this request.
export function waDonorsAssigned(requestId: string, donorIds: string[], organisationId: string) {
	return safely(async () => {
		const [request, ngo, donors] = await Promise.all([
			prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true, contact: true, hospital: true, bloodGroup: true, user: {select: {name: true, whatsappOptIn: true}}}}),
			getNgoWhatsapp(organisationId),
			prisma.donor.findMany({where: {id: {in: donorIds}}, select: {id: true, name: true, phone: true, User: {select: {whatsappOptIn: true}}}}),
		]);
		if (!request || !ngo.contactPhone) return;

		await sendWhatsapp({to: request.contact, event: "donorsAssignedRequester", params: [request.user.name ?? "there", request.id, ngo.name, ngo.contactPhone], relatedType: "Request", relatedId: request.id, requestId, recipientId: request.userId, skipReason: request.user.whatsappOptIn ? undefined : NO_CONSENT});

		for (const donor of donors) {
			await sendWhatsapp({to: donor.phone, event: "donorAssigned", params: [donor.name ?? "donor", request.bloodGroup ?? "-", request.hospital ?? "-", ngo.name, ngo.contactPhone], relatedType: "Donor", relatedId: donor.id, requestId, recipientId: donor.id, skipReason: donor.User?.whatsappOptIn ? undefined : NO_CONSENT});
		}
	});
}

// "Can you donate?" with a link to answer. Sent only once its template is approved and chosen in Settings.
export function waDonorAsk(askId: string) {
	return safely(async () => {
		const ask = await prisma.donorAsk.findUnique({
			where: {id: askId},
			select: {id: true, token: true, requestId: true, donorId: true, Donor: {select: {name: true, phone: true, User: {select: {whatsappOptIn: true}}}}, Organisation: {select: {name: true}}, Request: {select: {bloodGroup: true, hospital: true, requirementDate: true}}},
		});
		if (!ask) return;
		const {requirementDate} = ask.Request;
		await sendWhatsapp({
			to: ask.Donor.phone,
			event: "donorAsk",
			params: [ask.Donor.name ?? "donor", ask.Organisation.name ?? "Your NGO", ask.Request.bloodGroup ?? "-", ask.Request.hospital ?? "-", requirementDate ? dayjs(requirementDate).format("D MMM, h:mm A") : "as soon as possible"],
			buttonUrlSuffix: `respond/${ask.token}`,
			relatedType: "DonorAsk",
			relatedId: ask.id,
			requestId: ask.requestId,
			recipientId: ask.donorId,
			skipReason: ask.Donor.User?.whatsappOptIn ? undefined : NO_CONSENT,
		});
	});
}

export function waProofReminder(requestId: string) {
	return safely(async () => {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true, contact: true, user: {select: {name: true, whatsappOptIn: true}}}});
		if (!request) return;
		await sendWhatsapp({to: request.contact, event: "proofReminder", params: [request.user.name ?? "there", request.id], buttonUrlSuffix: "user/upload-proof", relatedType: "Request", relatedId: request.id, requestId, recipientId: request.userId, skipReason: request.user.whatsappOptIn ? undefined : NO_CONSENT});
	});
}

export function waRequestFulfilled(requestId: string) {
	return safely(async () => {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true, contact: true, user: {select: {name: true, whatsappOptIn: true}}}});
		if (!request) return;
		await sendWhatsapp({to: request.contact, event: "requestFulfilled", params: [request.user.name ?? "there", request.id], buttonUrlSuffix: `user/request/${request.id}/donate`, relatedType: "Request", relatedId: request.id, requestId, recipientId: request.userId, skipReason: request.user.whatsappOptIn ? undefined : NO_CONSENT});
	});
}

export function waDonationReceipt(donationId: string) {
	return safely(async () => {
		const donation = await prisma.donation.findUnique({
			where: {id: donationId},
			select: {id: true, receiptNumber: true, totalPaise: true, payerName: true, payerPhone: true, Request: {select: {contact: true}}, User: {select: {whatsappOptIn: true}}, Organisation: {select: {name: true}}},
		});
		if (!donation?.User.whatsappOptIn) return;
		await sendWhatsapp({
			to: donation.payerPhone ?? donation.Request.contact,
			event: "donationReceipt",
			params: [donation.payerName ?? "there", rupees(donation.totalPaise), donation.Organisation.name ?? "the NGO", donation.receiptNumber],
			buttonUrlSuffix: `user/donations/${donation.id}`,
			relatedType: "Donation",
			relatedId: donation.id,
		});
	});
}

export function waDonationReceivedNgo(donationId: string) {
	return safely(async () => {
		const donation = await prisma.donation.findUnique({where: {id: donationId}, select: {id: true, organisationId: true, requestId: true, ngoAmountPaise: true}});
		if (!donation || !donation.ngoAmountPaise) return; // 0 = donation to NearBlood itself, no NGO share
		const ngo = await getNgoWhatsapp(donation.organisationId);
		await sendWhatsapp({to: ngo.phoneIfOptedIn, event: "donationReceivedNgo", params: [ngo.name, rupees(donation.ngoAmountPaise), donation.requestId], buttonUrlSuffix: "ngo/donations", relatedType: "Donation", relatedId: donation.id});
	});
}

export function waNewRequestToNgos(requestId: string, organisationIds: string[]) {
	return safely(async () => {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, bloodGroup: true, units: true, hospital: true}});
		if (!request) return;
		for (const organisationId of organisationIds) {
			const ngo = await getNgoWhatsapp(organisationId);
			await sendWhatsapp({to: ngo.phoneIfOptedIn, event: "newRequestNgo", params: [ngo.name, request.bloodGroup ?? "-", String(request.units ?? "-"), request.hospital ?? "-"], buttonUrlSuffix: "ngo/requests", relatedType: "Request", relatedId: request.id, requestId, recipientId: organisationId, skipReason: ngo.whatsappOptIn ? undefined : NGO_OFF});
		}
	});
}

export function waDonorSignupNgo(donorId: string) {
	return safely(async () => {
		const donor = await prisma.donor.findUnique({where: {id: donorId}, select: {id: true, name: true, bloodGroup: true, organisationId: true}});
		if (!donor?.organisationId) return;
		const ngo = await getNgoWhatsapp(donor.organisationId);
		await sendWhatsapp({to: ngo.phoneIfOptedIn, event: "donorSignupNgo", params: [ngo.name, donor.name ?? "A donor", donor.bloodGroup ?? "-"], buttonUrlSuffix: "ngo/donors", relatedType: "Donor", relatedId: donor.id});
	});
}

export function waDonorApproved(donorId: string) {
	return safely(async () => {
		const donor = await prisma.donor.findUnique({where: {id: donorId}, select: {id: true, name: true, phone: true, User: {select: {whatsappOptIn: true}}, Organisation: {select: {name: true}}}});
		if (!donor?.User?.whatsappOptIn) return;
		await sendWhatsapp({to: donor.phone, event: "donorApproved", params: [donor.name ?? "donor", donor.Organisation?.name ?? "your NGO"], buttonUrlSuffix: "donor/dashboard", relatedType: "Donor", relatedId: donor.id});
	});
}

export function waCertificateIssued(requestDonorId: string) {
	return safely(async () => {
		const record = await prisma.requestDonors.findUnique({where: {id: requestDonorId}, select: {id: true, requestId: true, donorId: true, Donor: {select: {name: true, phone: true, User: {select: {whatsappOptIn: true}}}}, DonationCertificate: {select: {certificateNumber: true}}}});
		if (!record?.Donor || !record.DonationCertificate) return;
		await sendWhatsapp({to: record.Donor.phone, event: "certificateIssued", params: [record.Donor.name ?? "donor", record.DonationCertificate.certificateNumber], buttonUrlSuffix: `donor/certificates/${record.id}`, relatedType: "RequestDonors", relatedId: record.id, requestId: record.requestId ?? undefined, recipientId: record.donorId ?? undefined, skipReason: record.Donor.User?.whatsappOptIn ? undefined : NO_CONSENT});
	});
}

export function waCampReminder(registrationId: string) {
	return safely(async () => {
		const registration = await prisma.eventRegistration.findUnique({
			where: {id: registrationId},
			select: {id: true, Donor: {select: {name: true, phone: true, User: {select: {whatsappOptIn: true}}}}, Event: {select: {eventName: true, eventDate: true, venueName: true}}},
		});
		if (!registration?.Donor.User?.whatsappOptIn) return;
		await sendWhatsapp({
			to: registration.Donor.phone,
			event: "campReminder",
			params: [registration.Donor.name ?? "donor", registration.Event.eventName, dayjs(registration.Event.eventDate).format("DD MMM YYYY"), registration.Event.venueName ?? "-"],
			buttonUrlSuffix: "donor/camps",
			relatedType: "EventRegistration",
			relatedId: registration.id,
		});
	});
}

export function waProofRejected(requestId: string, reason: string, organisationIds: string[]) {
	return safely(async () => {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true, contact: true, user: {select: {name: true, whatsappOptIn: true}}}});
		if (!request) return;
		await sendWhatsapp({to: request.contact, event: "proofRejected", params: [request.user.name ?? "there", request.id, reason], relatedType: "Request", relatedId: request.id, requestId, recipientId: request.userId, skipReason: request.user.whatsappOptIn ? undefined : NO_CONSENT});
		for (const organisationId of organisationIds) {
			const ngo = await getNgoWhatsapp(organisationId);
			await sendWhatsapp({to: ngo.phoneIfOptedIn, event: "proofRejected", params: [ngo.name, request.id, reason], relatedType: "Request", relatedId: request.id, requestId, recipientId: organisationId, skipReason: ngo.whatsappOptIn ? undefined : NGO_OFF});
		}
	});
}
