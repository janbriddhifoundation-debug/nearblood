import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getPlatformSettings} from "@/services/settingsService";
import {getAvailableGateways, getClosedRequestForUser, getDonatableNgos} from "@/services/payments/donationService";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// Everything the "Thank the NGO" screen needs: the NGOs that helped, payment methods and limits
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const {id} = await params;
		const request = await getClosedRequestForUser(id, user.id);

		if (!request) {
			return NextResponse.json({error: "Request not found"}, {status: 404});
		}

		const [ngos, gateways, settings, donations] = await Promise.all([
			getDonatableNgos(id),
			getAvailableGateways(),
			getPlatformSettings(),
			prisma.donation.findMany({
				where: {requestId: id, userId: user.id, status: "SUCCESS"},
				orderBy: {paidAt: "desc"},
				select: {id: true, receiptNumber: true, amountPaise: true, paidAt: true, Organisation: {select: {name: true}}},
			}),
		]);

		return NextResponse.json(
			{
				success: true,
				request: {id: request.id, hospital: request.hospital, bloodGroup: request.bloodGroup, units: request.units, isClosed: request.isClosed},
				ngos,
				gateways,
				limits: {min: settings.minDonationRupees, max: settings.maxDonationRupees},
				donations,
				payer: {name: user.name, email: user.email},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
