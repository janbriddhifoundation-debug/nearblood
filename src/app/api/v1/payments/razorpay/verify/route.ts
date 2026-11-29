import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getRazorpay, isValidCheckoutSignature} from "@/services/payments/razorpayService";
import {markDonationFailed, markDonationSucceeded} from "@/services/payments/donationService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {razorpayVerifySchema} from "@/validationSchema/donationSchema";

// Called by the browser after Razorpay checkout succeeds. The signature proves Razorpay sent the result.
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = razorpayVerifySchema.safeParse(await req.json());

		if (!validationResult.success) {
			return NextResponse.json({error: "Invalid payment response"}, {status: 400});
		}

		const {donationId, razorpay_order_id, razorpay_payment_id, razorpay_signature} = validationResult.data;
		const donation = await prisma.donation.findFirst({where: {id: donationId, userId: user.id, gateway: "RAZORPAY"}, select: {id: true, gatewayOrderId: true}});

		if (!donation || donation.gatewayOrderId !== razorpay_order_id) {
			return NextResponse.json({error: "Donation not found"}, {status: 404});
		}

		const {keySecret} = await getRazorpay();
		if (!isValidCheckoutSignature({orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature, keySecret})) {
			await markDonationFailed(donation.id, "Payment signature did not match");
			return NextResponse.json({error: "We couldn't confirm this payment. If money was taken, it will be refunded automatically by Razorpay."}, {status: 400});
		}

		await markDonationSucceeded(donation.id, {gatewayPaymentId: razorpay_payment_id});

		return NextResponse.json({success: true, donationId: donation.id}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
