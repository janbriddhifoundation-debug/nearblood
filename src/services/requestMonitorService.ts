import dayjs from "dayjs";
import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import {COMPATIBLE_DONOR_GROUPS} from "@/data/Others";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";
import {ATTENTION_NEEDED_WITHIN_HOURS, ATTENTION_QUICK_CANCEL_DAYS, ATTENTION_QUICK_CANCEL_MINUTES, TAttentionKey} from "@/data/RequestEvents";
import {getPlatformSettings} from "@/services/settingsService";
import type {TPlatformSettings} from "@/validationSchema/settingsSchema";

// Dates are stored as UTC without a zone, so compare them as plain UTC timestamps
const utc = (date: Date | string) => Prisma.sql`${new Date(date).toISOString().slice(0, 23)}::timestamp`;

// "d" can give blood for request "r" on the needed day: group fits, free, and past the gap since the last donation
const donorCanGive = (settings: TPlatformSettings, now: Date) => Prisma.sql`
	d.status = 'APPROVED' AND d."isAvailable"
	AND (${JSON.stringify(COMPATIBLE_DONOR_GROUPS)}::jsonb -> r."bloodGroup") @> to_jsonb(d."bloodGroup")
	AND (d."lastDonatedAt" IS NULL OR d."lastDonatedAt" + make_interval(days => CASE WHEN d.gender = 'female' THEN ${settings.donationGapDaysFemale}::int ELSE ${settings.donationGapDaysMale}::int END) <= GREATEST(r."requirementDate", ${utc(now)}))
`;

export type TMonitoredRequest = {
	id: string;
	patientName: string | null;
	bloodGroup: string | null;
	units: number | null;
	urgency: string | null;
	hospital: string | null;
	locationName: string | null;
	contact: string | null;
	requirementDate: Date | null;
	createdAt: Date;
	closeReason: string | null;
	directNgo: string | null;
	requesterName: string | null;
	assignedTo: string | null;
	status: string | null;
	statusAt: Date | null;
	ngosAlerted: number;
	ngosViewed: number;
	donorsAsked: number;
	donorsSaidYes: number;
	donorsConfirmed: number;
	attention: TAttentionKey[];
};

type TListFilters = {status?: string; search?: string; bloodGroup?: string; attentionOnly?: boolean; assignedToId?: string; page: number; pageSize: number};
type TListRow = Omit<TMonitoredRequest, "attention"> & Record<TAttentionKey, boolean | null> & {total: number};

const ATTENTION_KEYS: TAttentionKey[] = ["noNgo", "notOpened", "noDonor", "neededSoon", "quickCancel"];

// All requests with how far each has got and why it may need our team
async function monitorQuery() {
	const settings = await getPlatformSettings();
	const now = new Date();
	const before = (amount: number, unit: "minute" | "day") => utc(dayjs(now).subtract(amount, unit).toDate());

	return Prisma.sql`
		WITH base AS (
			SELECT r.id, r."patientName", r."bloodGroup", r.units, r.urgency, r.hospital, r."locationName", r.contact, r."requirementDate", r."createdAt", r."closeReason", r."assignedToId",
				o.name AS "directNgo", u.name AS "requesterName", u.email AS "requesterEmail", staff.name AS "assignedTo",
				la.activity AS status, la."createdAt" AS "statusAt", sent."sentAt",
				ev."ngosAlerted", ev."ngosViewed", ev."donorsAsked", ev."lastAlertAt", ev."lastNgoActionAt", ev."lastNoteAt", ev."lastCancelBy",
				(SELECT COUNT(*)::int FROM "DonorAsk" a WHERE a."requestId" = r.id AND a.status = 'ACCEPTED') AS "donorsSaidYes",
				(SELECT COUNT(*)::int FROM "RequestDonors" rd WHERE rd."requestId" = r.id) AS "donorsConfirmed",
				EXISTS (
					SELECT 1 FROM "RequestEvent" e JOIN "Donor" d ON d."organisationId" = e."organisationId"
					WHERE e."requestId" = r.id AND e.type = 'NGO_ALERTED' AND ${donorCanGive(settings, now)}
				) AS "hasDonor"
			FROM "Request" r
			JOIN "User" u ON u.id = r."userId"
			LEFT JOIN "User" staff ON staff.id = r."assignedToId"
			LEFT JOIN "Organisation" o ON o.id = r."organisationId"
			LEFT JOIN LATERAL (SELECT activity, "createdAt" FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) la ON true
			LEFT JOIN LATERAL (SELECT MAX("createdAt") AS "sentAt" FROM "RequestActivity" WHERE "requestId" = r.id AND activity = 'REQUEST_SENT') sent ON true
			LEFT JOIN LATERAL (
				SELECT
					COUNT(DISTINCT "organisationId") FILTER (WHERE type = 'NGO_ALERTED')::int AS "ngosAlerted",
					COUNT(DISTINCT "organisationId") FILTER (WHERE type IN ('NGO_VIEWED', 'DONORS_VIEWED', 'DONOR_ASKED', 'DONOR_CONFIRMED'))::int AS "ngosViewed",
					COUNT(DISTINCT "donorId") FILTER (WHERE type = 'DONOR_ASKED')::int AS "donorsAsked",
					MAX("createdAt") FILTER (WHERE type = 'NGO_ALERTED') AS "lastAlertAt",
					MAX("createdAt") FILTER (WHERE type IN ('NGO_VIEWED', 'DONORS_VIEWED', 'DONOR_ASKED', 'DONOR_CONFIRMED')) AS "lastNgoActionAt",
					MAX("createdAt") FILTER (WHERE type = 'NOTE') AS "lastNoteAt",
					(ARRAY_AGG("actorType" ORDER BY "createdAt" DESC) FILTER (WHERE type = 'CANCELLED'))[1] AS "lastCancelBy"
				FROM "RequestEvent" WHERE "requestId" = r.id
			) ev ON true
			WHERE r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}
		), flagged AS (
			SELECT base.*,
				status = 'REQUEST_SENT' AND "ngosAlerted" = 0 AS "noNgo",
				status = 'REQUEST_SENT' AND "ngosAlerted" > 0 AND "lastAlertAt" < ${before(settings.ngoResponseMinutes, "minute")} AND ("lastNgoActionAt" IS NULL OR "lastNgoActionAt" < "sentAt") AS "notOpened",
				status = 'REQUEST_SENT' AND "ngosAlerted" > 0 AND NOT "hasDonor" AS "noDonor",
				status = 'REQUEST_SENT' AND "requirementDate" < ${utc(dayjs(now).add(ATTENTION_NEEDED_WITHIN_HOURS, "hour").toDate())} AS "neededSoon",
				status = 'REQUEST_CANCELLED' AND "lastCancelBy" = 'REQUESTER' AND "statusAt" - "sentAt" < make_interval(mins => ${ATTENTION_QUICK_CANCEL_MINUTES}::int)
					AND "statusAt" > ${before(ATTENTION_QUICK_CANCEL_DAYS, "day")} AND ("lastNoteAt" IS NULL OR "lastNoteAt" < "statusAt") AS "quickCancel"
			FROM base
		)
	`;
}

const NEEDS_ATTENTION = Prisma.sql`("noNgo" OR "notOpened" OR "noDonor" OR "neededSoon" OR "quickCancel")`;

export async function listMonitoredRequests({status, search, bloodGroup, attentionOnly, assignedToId, page, pageSize}: TListFilters) {
	const where: Prisma.Sql[] = [Prisma.sql`true`];
	if (status) where.push(Prisma.sql`status = ${status}`);
	if (bloodGroup) where.push(Prisma.sql`"bloodGroup" = ${bloodGroup}`);
	if (assignedToId) where.push(Prisma.sql`"assignedToId" = ${assignedToId}`);
	if (attentionOnly) where.push(NEEDS_ATTENTION);
	if (search) {
		// % and _ are searched for as typed
		const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
		const digits = search.replace(/\D/g, "").slice(-10);
		where.push(Prisma.sql`(id ILIKE ${like} OR "patientName" ILIKE ${like} OR hospital ILIKE ${like} OR "locationName" ILIKE ${like} OR "requesterName" ILIKE ${like} OR "requesterEmail" ILIKE ${like}
			OR ${digits.length >= 5 && /^[\d\s+()-]+$/.test(search) ? Prisma.sql`regexp_replace(contact, '\\D', '', 'g') LIKE ${`%${digits}%`}` : Prisma.sql`false`})`);
	}

	const base = await monitorQuery();
	const rows = await prisma.$queryRaw<TListRow[]>`
		${base}
		SELECT *, COUNT(*) OVER()::int AS total FROM flagged WHERE ${Prisma.join(where, " AND ")}
		ORDER BY "createdAt" DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
	`;

	const data = rows.map(({total: _total, ...row}) => {
		void _total;
		return {
			id: row.id,
			patientName: row.patientName,
			bloodGroup: row.bloodGroup,
			units: row.units,
			urgency: row.urgency,
			hospital: row.hospital,
			locationName: row.locationName,
			contact: row.contact,
			requirementDate: row.requirementDate,
			createdAt: row.createdAt,
			closeReason: row.closeReason,
			directNgo: row.directNgo,
			requesterName: row.requesterName,
			assignedTo: row.assignedTo,
			status: row.status,
			statusAt: row.statusAt,
			ngosAlerted: row.ngosAlerted,
			ngosViewed: row.ngosViewed,
			donorsAsked: row.donorsAsked,
			donorsSaidYes: row.donorsSaidYes,
			donorsConfirmed: row.donorsConfirmed,
			attention: ATTENTION_KEYS.filter((key) => row[key]),
		} satisfies TMonitoredRequest;
	});
	return {data, total: rows[0]?.total ?? 0};
}

export async function countRequestsNeedingAttention() {
	const base = await monitorQuery();
	const [row] = await prisma.$queryRaw<{count: number}[]>`${base} SELECT COUNT(*)::int AS count FROM flagged WHERE ${NEEDS_ATTENTION}`;
	return row?.count ?? 0;
}

export async function getRequestAttention(requestId: string): Promise<TAttentionKey[]> {
	const base = await monitorQuery();
	const [row] = await prisma.$queryRaw<TListRow[]>`${base} SELECT * FROM flagged WHERE id = ${requestId}`;
	return row ? ATTENTION_KEYS.filter((key) => row[key]) : [];
}

export type TNgoCoverage = {id: string; name: string | null; phone: string | null; distanceKm: number | null; inRange: boolean; whatsappOptIn: boolean; freeDonors: number; matchingDonors: number};

// Every approved NGO with its distance to the hospital and its donors who could give for this request, nearest first
export async function getRequestNgoCoverage(requestId: string): Promise<TNgoCoverage[]> {
	const settings = await getPlatformSettings();
	return prisma.$queryRaw<TNgoCoverage[]>`
		SELECT o.id, o.name, o."whatsappOptIn", place."distanceKm", COALESCE(place."distanceKm" <= ${settings.requestRadiusKm}, false) AS "inRange",
			(SELECT c.phone FROM "OrganisationContact" c WHERE c."organisationId" = o.id LIMIT 1) AS phone,
			(SELECT COUNT(*)::int FROM "Donor" d WHERE d."organisationId" = o.id AND ${donorCanGive(settings, new Date())}) AS "freeDonors",
			(SELECT COUNT(*)::int FROM "Donor" d WHERE d."organisationId" = o.id AND d.status = 'APPROVED' AND (${JSON.stringify(COMPATIBLE_DONOR_GROUPS)}::jsonb -> r."bloodGroup") @> to_jsonb(d."bloodGroup")) AS "matchingDonors"
		FROM "Request" r
		CROSS JOIN "Organisation" o
		LEFT JOIN LATERAL (SELECT MIN(ST_Distance(g.location, r.location)) / 1000 AS "distanceKm" FROM "OrganisationRegion" g WHERE g."organisationId" = o.id) place ON true
		WHERE r.id = ${requestId} AND o."approvedAt" IS NOT NULL
		ORDER BY place."distanceKm" ASC NULLS LAST, o.name
	`;
}
