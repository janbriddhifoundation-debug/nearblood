import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {refundRazorpayPayment} from "@/services/payments/razorpayService";
import {logAudit} from "@/services/auditService";
import {notifyUsers} from "@/services/notificationService";
import {getErrorMessage} from "@/utils/getErrorMessage";

const refundSchema = z.object({
	reason: z.string().trim().min(5, "Give a reason (kept in the logs)").max(300),
	// CCAvenue refunds are made in the CCAvenue dashboard; the admin records the reference here
	manualReference: z.string().trim().max(100).optional(),
});

type RouteParams = {params: Promise<{id: string}>};

// Full refund of the amount the payer was charged. Not allowed once the donation is part of an NGO payout.
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("payments");
		if (error) return response;

		const validationResult = refundSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const {reason, manualReference} = validationResult.data;
		const donation = await prisma.donation.findUnique({where: {id}, select: {id: true, receiptNumber: true, status: true, gateway: true, gatewayPaymentId: true, totalPaise: true, payoutId: true, userId: true}});

		if (!donation) return NextResponse.json({error: "Donation not found"}, {status: 404});
		if (donation.status !== "SUCCESS") return NextResponse.json({error: "Only successful donations can be refunded"}, {status: 400});
		if (donation.payoutId) return NextResponse.json({error: "This donation was already paid out to the NGO. Recover it from the NGO before refunding."}, {status: 400});

		let refundReference = manualReference ?? null;

		if (donation.gateway === "RAZORPAY") {
			if (!donation.gatewayPaymentId) return NextResponse.json({error: "No Razorpay payment ID on this donation"}, {status: 400});
			refundReference = (await refundRazorpayPayment(donation.gatewayPaymentId, donation.totalPaise)).refundId;
		} else if (!refundReference) {
			return NextResponse.json({error: "Refund it in the CCAvenue dashboard first, then enter the refund reference here"}, {status: 400});
		}

		await prisma.donation.update({where: {id}, data: {status: "REFUNDED", refundedAt: new Date(), refundReference}});
		await logAudit(user, {action: "DONATION_REFUNDED", entityType: "Donation", entityId: id, summary: `Refunded ${donation.receiptNumber} (${refundReference}): ${reason}`});
		await notifyUsers([donation.userId], {type: "DONATION_REFUNDED", title: "Your donation was refunded", message: `Receipt ${donation.receiptNumber}. The money reaches your account in 5-7 working days.`, link: `/user/donations/${id}`});

		return NextResponse.json({success: true, refundReference}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
