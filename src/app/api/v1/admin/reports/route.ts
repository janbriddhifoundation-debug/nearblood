import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TMonthCount = {month: Date; count: bigint};
type TMonthSourceCount = {month: Date; source: string; count: bigint};

// Every month in the range, so charts show gaps as zero instead of skipping them
function listMonths(from: dayjs.Dayjs, to: dayjs.Dayjs) {
	const months: string[] = [];
	for (let cursor = from.startOf("month"); !cursor.isAfter(to, "month"); cursor = cursor.add(1, "month")) {
		months.push(cursor.format("YYYY-MM"));
	}
	return months;
}

function toMonthMap(rows: TMonthCount[]) {
	return Object.fromEntries(rows.map((row) => [dayjs(row.month).format("YYYY-MM"), Number(row.count)]));
}

// Platform-wide trends for the admin Reports page. Defaults to the last 12 months.
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("reports");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const to = searchParams.get("to") ? dayjs(searchParams.get("to")).endOf("day") : dayjs().endOf("day");
		const from = searchParams.get("from") ? dayjs(searchParams.get("from")).startOf("day") : to.subtract(11, "month").startOf("month");

		if (!from.isValid() || !to.isValid() || from.isAfter(to)) {
			return NextResponse.json({error: "Invalid date range"}, {status: 400});
		}

		const fromDate = from.toDate();
		const toDate = to.toDate();

		const [requestsByMonth, donationsByMonth, donorsByMonth, requestsByBloodGroup, requestOutcomes, topNgos, newNgos, campTotals] = await Promise.all([
			prisma.$queryRaw<TMonthCount[]>`
				SELECT date_trunc('month', "createdAt") AS month, COUNT(*) AS count
				FROM "Request" WHERE "createdAt" BETWEEN ${fromDate} AND ${toDate}
				GROUP BY 1 ORDER BY 1
			`,
			prisma.$queryRaw<TMonthCount[]>`
				SELECT date_trunc('month', "generatedAt") AS month, COUNT(*) AS count
				FROM "DonationCertificate" WHERE "revokedAt" IS NULL AND "generatedAt" BETWEEN ${fromDate} AND ${toDate}
				GROUP BY 1 ORDER BY 1
			`,
			prisma.$queryRaw<TMonthSourceCount[]>`
				SELECT date_trunc('month', "createdAt") AS month, source::text AS source, COUNT(*) AS count
				FROM "Donor" WHERE "createdAt" BETWEEN ${fromDate} AND ${toDate}
				GROUP BY 1, 2 ORDER BY 1
			`,
			prisma.request.groupBy({by: ["bloodGroup"], where: {createdAt: {gte: fromDate, lte: toDate}}, _count: {_all: true}}),
			prisma.$queryRaw<{stage: string | null; count: bigint}[]>`
				SELECT ra.activity AS stage, COUNT(*) AS count
				FROM "Request" r
				LEFT JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) ra ON true
				WHERE r."createdAt" BETWEEN ${fromDate} AND ${toDate}
				GROUP BY 1
			`,
			prisma.$queryRaw<{id: string; name: string | null; donations: bigint; requestsServed: bigint; activeDonors: bigint}[]>`
				SELECT o.id, o.name,
					COUNT(DISTINCT dc.id) AS donations,
					COUNT(DISTINCT rd."requestId") AS "requestsServed",
					(SELECT COUNT(*) FROM "Donor" d WHERE d."organisationId" = o.id AND d.status = 'APPROVED') AS "activeDonors"
				FROM "Organisation" o
				JOIN "RequestDonors" rd ON rd."organisationId" = o.id
				JOIN "Request" r ON r.id = rd."requestId"
				LEFT JOIN "DonationCertificate" dc ON dc."requestDonorId" = rd.id AND dc."revokedAt" IS NULL AND dc."generatedAt" BETWEEN ${fromDate} AND ${toDate}
				-- RequestDonors.createdAt was never filled before 2026-11-26, so filter on the request's date
				WHERE r."createdAt" BETWEEN ${fromDate} AND ${toDate}
				GROUP BY o.id
				ORDER BY donations DESC, "requestsServed" DESC
				LIMIT 10
			`,
			prisma.organisation.count({where: {approvedAt: {gte: fromDate, lte: toDate}}}),
			prisma.ngoEvent.aggregate({where: {eventDate: {gte: fromDate, lte: toDate}}, _count: {_all: true}, _sum: {unitsCollected: true, actualDonors: true}}),
		]);

		const months = listMonths(from, to);
		const requestMap = toMonthMap(requestsByMonth);
		const donationMap = toMonthMap(donationsByMonth);
		const donorMap = donorsByMonth.reduce<Record<string, {SELF: number; NGO: number}>>((acc, row) => {
			const key = dayjs(row.month).format("YYYY-MM");
			acc[key] = acc[key] ?? {SELF: 0, NGO: 0};
			acc[key][row.source === "SELF" ? "SELF" : "NGO"] = Number(row.count);
			return acc;
		}, {});

		const monthly = months.map((month) => ({
			month,
			requests: requestMap[month] ?? 0,
			donations: donationMap[month] ?? 0,
			selfSignups: donorMap[month]?.SELF ?? 0,
			ngoAdded: donorMap[month]?.NGO ?? 0,
		}));

		const outcomes = Object.fromEntries(requestOutcomes.map((row) => [row.stage ?? "UNKNOWN", Number(row.count)]));

		return NextResponse.json(
			{
				success: true,
				range: {from: from.format("YYYY-MM-DD"), to: to.format("YYYY-MM-DD")},
				totals: {
					requests: monthly.reduce((sum, row) => sum + row.requests, 0),
					requestsClosed: outcomes.REQUEST_CLOSED ?? 0,
					donations: monthly.reduce((sum, row) => sum + row.donations, 0),
					newDonors: monthly.reduce((sum, row) => sum + row.selfSignups + row.ngoAdded, 0),
					newNgos,
					camps: campTotals._count._all,
					campUnits: campTotals._sum.unitsCollected ?? 0,
					campDonors: campTotals._sum.actualDonors ?? 0,
				},
				monthly,
				requestsByBloodGroup: requestsByBloodGroup.map((row) => ({bloodGroup: row.bloodGroup ?? "Unknown", count: row._count._all})),
				outcomes,
				topNgos: topNgos.map((row) => ({id: row.id, name: row.name, donations: Number(row.donations), requestsServed: Number(row.requestsServed), activeDonors: Number(row.activeDonors)})),
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
