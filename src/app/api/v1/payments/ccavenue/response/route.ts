import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {parseCcavenueResponse} from "@/services/payments/ccavenueService";
import {markDonationFailed, markDonationSucceeded} from "@/services/payments/donationService";

// CCAvenue posts the encrypted result here from the payer's browser (no NearBlood session cookie on this cross-site POST).
// Only CCAvenue knows our working key, so a response that decrypts and matches the order and amount is genuine.
export async function POST(req: NextRequest) {
	const origin = req.nextUrl.origin;

	try {
		const form = await req.formData();
		const encResp = form.get("encResp");

		if (typeof encResp !== "string" || !encResp) {
			return NextResponse.redirect(`${origin}/user/dashboard?payment=failed`, 303);
		}

		const result = await parseCcavenueResponse(encResp);
		const donationId = result.merchant_param1;
		const donation = donationId ? await prisma.donation.findFirst({where: {id: donationId, gateway: "CCAVENUE"}, select: {id: true, receiptNumber: true, totalPaise: true}}) : null;

		if (!donation || result.order_id !== donation.receiptNumber) {
			return NextResponse.redirect(`${origin}/user/dashboard?payment=failed`, 303);
		}

		const paidPaise = Math.round(Number(result.amount) * 100);

		if (result.order_status === "Success" && paidPaise === donation.totalPaise) {
			await markDonationSucceeded(donation.id, {gatewayPaymentId: result.tracking_id ?? result.bank_ref_no ?? "ccavenue"});
		} else {
			const reason = result.order_status === "Success" ? `Amount mismatch (${result.amount})` : (result.failure_message || result.status_message || result.order_status || "Payment not completed");
			await markDonationFailed(donation.id, reason);
		}

		return NextResponse.redirect(`${origin}/user/donations/${donation.id}`, 303);
	} catch (error) {
		console.error("CCAvenue response error:", error);
		return NextResponse.redirect(`${origin}/user/dashboard?payment=failed`, 303);
	}
}
