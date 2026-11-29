import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getRazorpay, isValidWebhookSignature} from "@/services/payments/razorpayService";
import {markDonationFailed, markDonationSucceeded} from "@/services/payments/donationService";
import {logAudit} from "@/services/auditService";

// Razorpay -> server events. Confirms payments even if the payer closed the browser, records the gateway fee and refunds.
// Always answers 200 for events we can't match, so Razorpay doesn't retry forever.
export async function POST(req: NextRequest) {
	const rawBody = await req.text();
	const {webhookSecret} = await getRazorpay();

	if (!isValidWebhookSignature(rawBody, req.headers.get("x-razorpay-signature") ?? "", webhookSecret)) {
		return NextResponse.json({error: "Invalid signature"}, {status: 400});
	}

	try {
		const event = JSON.parse(rawBody);
		const payment = event?.payload?.payment?.entity;
		const refund = event?.payload?.refund?.entity;
		const orderId: string | undefined = payment?.order_id;

		const donation = orderId ? await prisma.donation.findUnique({where: {gatewayOrderId: orderId}, select: {id: true, status: true, receiptNumber: true}}) : refund?.payment_id ? await prisma.donation.findFirst({where: {gatewayPaymentId: refund.payment_id}, select: {id: true, status: true, receiptNumber: true}}) : null;

		if (!donation) return NextResponse.json({received: true}, {status: 200});

		switch (event.event) {
			case "payment.captured":
				await markDonationSucceeded(donation.id, {gatewayPaymentId: payment.id, gatewayFeePaise: typeof payment.fee === "number" ? payment.fee : null});
				break;
			case "payment.failed":
				await markDonationFailed(donation.id, payment?.error_description ?? "Payment failed");
				break;
			case "refund.processed":
				if (donation.status !== "REFUNDED") {
					await prisma.donation.update({where: {id: donation.id}, data: {status: "REFUNDED", refundedAt: new Date(), refundReference: refund?.id ?? null}});
					await logAudit(null, {action: "DONATION_REFUNDED", entityType: "Donation", entityId: donation.id, summary: `${donation.receiptNumber} refunded (Razorpay ${refund?.id ?? ""})`});
				}
				break;
		}

		return NextResponse.json({received: true}, {status: 200});
	} catch (error) {
		console.error("Razorpay webhook error:", error);
		return NextResponse.json({error: "Webhook processing failed"}, {status: 500});
	}
}
