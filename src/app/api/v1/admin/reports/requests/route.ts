import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";
import {closeReasonLabel} from "@/data/RequestEvents";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TSpeed = {total: number; opened: number; openedMinutes: number | null; responded: number; respondedMinutes: number | null; confirmed: number; confirmedMinutes: number | null};
type TNgoRow = {id: string; name: string | null; alerted: number; opened: number; responded: number};

// "GMCH, Bhangagarh, Guwahati, Kamrup Metropolitan District, Assam, 781005, India" -> "Kamrup Metropolitan District, Assam"
function districtOf(locationName: string | null) {
	const parts = (locationName ?? "")
		.split(",")
		.map((part) => part.trim())
		.filter((part) => part && !/^\d+$/.test(part) && part.toLowerCase() !== "india");
	return parts.slice(-2).join(", ") || "Unknown";
}

// How fast blood requests are answered, how they end, which NGOs don't respond and where NGOs are missing. Same dates as the main report.
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("reports");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const to = searchParams.get("to") ? dayjs(searchParams.get("to")).endOf("day") : dayjs().endOf("day");
		const from = searchParams.get("from") ? dayjs(searchParams.get("from")).startOf("day") : to.subtract(11, "month").startOf("month");
		if (!from.isValid() || !to.isValid() || from.isAfter(to)) return NextResponse.json({error: "Invalid date range"}, {status: 400});
		const [fromDate, toDate] = [from.toDate(), to.toDate()];

		const [[speed], outcomes, ngos, uncovered] = await Promise.all([
			// Opened = an NGO loaded it; responded = asked or confirmed a donor
			prisma.$queryRaw<TSpeed[]>`
				WITH steps AS (
					SELECT r.id, r."createdAt" AS sent,
						MIN(e."createdAt") FILTER (WHERE e.type IN ('NGO_VIEWED', 'DONORS_VIEWED', 'DONOR_ASKED', 'DONOR_CONFIRMED')) AS opened,
						MIN(e."createdAt") FILTER (WHERE e.type IN ('DONOR_ASKED', 'DONOR_CONFIRMED')) AS responded,
						MIN(e."createdAt") FILTER (WHERE e.type = 'DONOR_CONFIRMED') AS confirmed
					FROM "Request" r LEFT JOIN "RequestEvent" e ON e."requestId" = r.id AND e."createdAt" >= r."createdAt"
					WHERE r."createdAt" BETWEEN ${fromDate} AND ${toDate} AND r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}
					GROUP BY r.id
				)
				SELECT COUNT(*)::int AS total,
					COUNT(opened)::int AS opened, (AVG(EXTRACT(EPOCH FROM opened - sent)) / 60)::float AS "openedMinutes",
					COUNT(responded)::int AS responded, (AVG(EXTRACT(EPOCH FROM responded - sent)) / 60)::float AS "respondedMinutes",
					COUNT(confirmed)::int AS confirmed, (AVG(EXTRACT(EPOCH FROM confirmed - sent)) / 60)::float AS "confirmedMinutes"
				FROM steps
			`,
			prisma.$queryRaw<{status: string | null; closeReason: string | null; count: number}[]>`
				SELECT la.activity AS status, CASE WHEN la.activity = 'REQUEST_CANCELLED' THEN r."closeReason" END AS "closeReason", COUNT(*)::int AS count
				FROM "Request" r
				LEFT JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) la ON true
				WHERE r."createdAt" BETWEEN ${fromDate} AND ${toDate} AND r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}
				GROUP BY 1, 2
			`,
			prisma.$queryRaw<TNgoRow[]>`
				SELECT o.id, o.name,
					COUNT(DISTINCT e."requestId") FILTER (WHERE e.type = 'NGO_ALERTED')::int AS alerted,
					COUNT(DISTINCT e."requestId") FILTER (WHERE e.type IN ('NGO_VIEWED', 'DONORS_VIEWED', 'DONOR_ASKED', 'DONOR_CONFIRMED'))::int AS opened,
					COUNT(DISTINCT e."requestId") FILTER (WHERE e.type IN ('DONOR_ASKED', 'DONOR_CONFIRMED'))::int AS responded
				FROM "RequestEvent" e JOIN "Organisation" o ON o.id = e."organisationId" JOIN "Request" r ON r.id = e."requestId"
				WHERE r."createdAt" BETWEEN ${fromDate} AND ${toDate}
					AND EXISTS (SELECT 1 FROM "RequestEvent" a WHERE a."requestId" = e."requestId" AND a."organisationId" = e."organisationId" AND a.type = 'NGO_ALERTED')
				GROUP BY o.id
			`,
			prisma.request.findMany({where: {createdAt: {gte: fromDate, lte: toDate}, Events: {some: {type: "NO_NGO_NEARBY"}}}, orderBy: {createdAt: "desc"}, select: {locationName: true, createdAt: true}}),
		]);

		const areas = new Map<string, {area: string; requests: number; lastAt: Date}>();
		for (const {locationName, createdAt} of uncovered) {
			const area = districtOf(locationName);
			const row = areas.get(area);
			if (row) row.requests++;
			else areas.set(area, {area, requests: 1, lastAt: createdAt});
		}
		const count = (status: string) => outcomes.filter((row) => row.status === status).reduce((sum, row) => sum + row.count, 0);

		return NextResponse.json(
			{
				success: true,
				speed,
				outcomes: {
					open: count("REQUEST_SENT") + count("DONORS_ASSIGNED") + count("DONATION_PROOF_SUBMITTED"),
					fulfilled: count("REQUEST_CLOSED"),
					expired: count("REQUEST_EXPIRED"),
					cancelled: count("REQUEST_CANCELLED"),
				},
				cancelReasons: outcomes
					.filter((row) => row.status === "REQUEST_CANCELLED")
					.map((row) => ({reason: closeReasonLabel(row.closeReason), count: row.count}))
					.sort((a, b) => b.count - a.count),
				// Most unanswered first
				ngos: ngos.map((row) => ({...row, unanswered: row.alerted - row.responded})).sort((a, b) => b.unanswered - a.unanswered || b.alerted - a.alerted),
				uncoveredAreas: [...areas.values()].sort((a, b) => b.requests - a.requests),
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
