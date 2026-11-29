import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getDonationTotals} from "@/services/payments/payoutService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// The NGO's donations (their share), payouts and totals
export async function GET(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!user.organisationId) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		const organisationId = user.organisationId;
		const page = Math.max(Number(req.nextUrl.searchParams.get("page")) || 1, 1);
		const pageSize = 10;

		const [donations, total, payouts, totals] = await Promise.all([
			prisma.donation.findMany({
				where: {organisationId, status: {in: ["SUCCESS", "REFUNDED"]}},
				orderBy: {paidAt: "desc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {id: true, receiptNumber: true, requestId: true, payerName: true, message: true, amountPaise: true, platformFeePaise: true, ngoAmountPaise: true, status: true, paidAt: true, Payout: {select: {utr: true, paidOn: true}}},
			}),
			prisma.donation.count({where: {organisationId, status: {in: ["SUCCESS", "REFUNDED"]}}}),
			prisma.ngoPayout.findMany({where: {organisationId}, orderBy: {paidOn: "desc"}, select: {id: true, amountPaise: true, utr: true, paidOn: true, note: true, _count: {select: {Donations: true}}}}),
			getDonationTotals(organisationId),
		]);

		return NextResponse.json(
			{
				success: true,
				data: donations,
				pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)},
				payouts: payouts.map(({_count, ...payout}) => ({...payout, donationCount: _count.Donations})),
				totals: {
					donationCount: totals.donationCount,
					donatedPaise: totals.donatedPaise,
					platformFeePaise: totals.platformFeePaise,
					ngoEarnedPaise: totals.ngoEarnedPaise,
					paidOutPaise: totals.paidOutPaise,
					duePaise: totals.duePaise,
				},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
