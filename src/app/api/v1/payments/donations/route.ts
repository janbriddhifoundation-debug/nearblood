import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getPlatformSettings} from "@/services/settingsService";
import {calculateDonation, generateReceiptNumber, getAvailableGateways, getClosedRequestForUser, getDonatableNgos} from "@/services/payments/donationService";
import {createRazorpayOrder} from "@/services/payments/razorpayService";
import {buildCcavenueRequest} from "@/services/payments/ccavenueService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {createDonationSchema} from "@/validationSchema/donationSchema";

// Starts a donation: works out the amounts on the server, saves a CREATED donation and opens the gateway
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = createDonationSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {requestId, organisationId, amountRupees, gateway, payerName, payerPhone, message} = validationResult.data;

		const [request, ngos, gateways, settings] = await Promise.all([getClosedRequestForUser(requestId, user.id), getDonatableNgos(requestId), getAvailableGateways(), getPlatformSettings()]);

		if (!request) {
			return NextResponse.json({error: "Request not found"}, {status: 404});
		}
		if (!request.isClosed) {
			return NextResponse.json({error: "You can donate once your request is fulfilled"}, {status: 400});
		}
		const recipient = ngos.find((ngo) => ngo.id === organisationId && ngo.canReceive);
		if (!recipient) {
			return NextResponse.json({error: "This NGO can't receive online donations yet"}, {status: 400});
		}

		const selectedGateway = gateways.find((item) => item.key === gateway);
		if (!selectedGateway) {
			return NextResponse.json({error: "This payment method isn't available right now"}, {status: 400});
		}
		if (amountRupees < settings.minDonationRupees || amountRupees > settings.maxDonationRupees) {
			return NextResponse.json({error: `Please enter an amount between ₹${settings.minDonationRupees} and ₹${settings.maxDonationRupees.toLocaleString("en-IN")}`}, {status: 400});
		}

		// Donations to NearBlood itself stay in full with the platform (no NGO share to pay out)
		const amounts = calculateDonation({amountRupees, processingFeePercent: selectedGateway.processingFeePercent, platformFeePercent: recipient.isPlatform ? 100 : settings.platformFeePercent});
		const receiptNumber = await generateReceiptNumber();

		const donation = await prisma.donation.create({
			data: {
				receiptNumber,
				requestId,
				organisationId,
				userId: user.id,
				payerName: payerName || user.name,
				payerEmail: user.email,
				payerPhone: payerPhone || null,
				message: message || null,
				gateway,
				...amounts,
			},
			select: {id: true, receiptNumber: true, totalPaise: true},
		});

		const origin = req.nextUrl.origin;

		if (gateway === "RAZORPAY") {
			const order = await createRazorpayOrder({amountPaise: donation.totalPaise, receipt: donation.receiptNumber, notes: {donationId: donation.id, requestId}});
			await prisma.donation.update({where: {id: donation.id}, data: {gatewayOrderId: order.orderId, status: "PENDING"}});

			return NextResponse.json(
				{
					success: true,
					donationId: donation.id,
					gateway,
					razorpay: {keyId: order.keyId, orderId: order.orderId, amount: donation.totalPaise, currency: "INR", prefill: {name: payerName || user.name || "", email: user.email, contact: payerPhone || ""}},
				},
				{status: 201},
			);
		}

		// CCAvenue: the receipt number doubles as their order id
		const ccavenue = await buildCcavenueRequest({
			orderId: donation.receiptNumber,
			amountRupees: (donation.totalPaise / 100).toFixed(2),
			redirectUrl: `${origin}/api/v1/payments/ccavenue/response`,
			cancelUrl: `${origin}/api/v1/payments/ccavenue/response`,
			billingName: payerName || user.name,
			billingEmail: user.email,
			billingTel: payerPhone,
			donationId: donation.id,
		});
		await prisma.donation.update({where: {id: donation.id}, data: {gatewayOrderId: donation.receiptNumber, status: "PENDING"}});

		return NextResponse.json({success: true, donationId: donation.id, gateway, ccavenue}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
