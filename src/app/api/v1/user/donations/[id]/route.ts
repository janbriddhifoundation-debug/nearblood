import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {GATEWAY_LABELS} from "@/services/payments/donationService";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// One donation's receipt. The platform/NGO split is intentionally not included (it's between NearBlood and the NGO).
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const {id} = await params;
		const donation = await prisma.donation.findFirst({
			where: {id, userId: user.id},
			select: {
				id: true,
				receiptNumber: true,
				requestId: true,
				payerName: true,
				payerEmail: true,
				message: true,
				amountPaise: true,
				processingFeePaise: true,
				totalPaise: true,
				gateway: true,
				gatewayPaymentId: true,
				status: true,
				failureReason: true,
				paidAt: true,
				refundedAt: true,
				createdAt: true,
				Organisation: {select: {name: true, address: true, BankAccount: {select: {pan: true, reg80GNumber: true}}}},
			},
		});

		if (!donation) {
			return NextResponse.json({error: "Donation not found"}, {status: 404});
		}

		const {Organisation, ...rest} = donation;

		return NextResponse.json(
			{
				success: true,
				donation: {
					...rest,
					gatewayLabel: GATEWAY_LABELS[donation.gateway],
					organisation: {name: Organisation.name, address: Organisation.address, pan: Organisation.BankAccount?.pan ?? null, reg80GNumber: Organisation.BankAccount?.reg80GNumber ?? null},
				},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
