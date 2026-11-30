import {prisma} from "../../../prisma/prisma";

// What each NGO is owed: successful donations not yet covered by a payout
export async function getNgoBalances(organisationId?: string) {
	const grouped = await prisma.donation.groupBy({
		by: ["organisationId"],
		// ngoAmountPaise 0 = a donation to NearBlood itself, nothing to pay out
		where: {status: "SUCCESS", payoutId: null, ngoAmountPaise: {gt: 0}, ...(organisationId ? {organisationId} : {})},
		_sum: {ngoAmountPaise: true, platformFeePaise: true, amountPaise: true},
		_count: {_all: true},
		_min: {paidAt: true},
	});

	return grouped.map((row) => ({
		organisationId: row.organisationId,
		duePaise: row._sum.ngoAmountPaise ?? 0,
		platformFeePaise: row._sum.platformFeePaise ?? 0,
		donationCount: row._count._all,
		oldestPaidAt: row._min.paidAt,
	}));
}

// Totals for an NGO (or the whole platform when organisationId is omitted)
export async function getDonationTotals(organisationId?: string) {
	const where = organisationId ? {organisationId} : {};
	const [success, refunded, paidOut] = await Promise.all([
		prisma.donation.aggregate({where: {...where, status: "SUCCESS"}, _sum: {amountPaise: true, ngoAmountPaise: true, platformFeePaise: true, processingFeePaise: true, totalPaise: true, gatewayFeePaise: true}, _count: {_all: true}}),
		prisma.donation.aggregate({where: {...where, status: "REFUNDED"}, _sum: {amountPaise: true}, _count: {_all: true}}),
		prisma.ngoPayout.aggregate({where: organisationId ? {organisationId} : {}, _sum: {amountPaise: true}, _count: {_all: true}}),
	]);

	const ngoEarnedPaise = success._sum.ngoAmountPaise ?? 0;
	const paidOutPaise = paidOut._sum.amountPaise ?? 0;

	return {
		donationCount: success._count._all,
		donatedPaise: success._sum.amountPaise ?? 0,
		collectedPaise: success._sum.totalPaise ?? 0,
		processingChargesPaise: success._sum.processingFeePaise ?? 0,
		gatewayFeesPaise: success._sum.gatewayFeePaise ?? 0,
		platformFeePaise: success._sum.platformFeePaise ?? 0,
		ngoEarnedPaise,
		paidOutPaise,
		payoutCount: paidOut._count._all,
		duePaise: ngoEarnedPaise - paidOutPaise,
		refundedCount: refunded._count._all,
		refundedPaise: refunded._sum.amountPaise ?? 0,
	};
}
