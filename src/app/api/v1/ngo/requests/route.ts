import {NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {isOpenRequest} from "@/data/RequestStatus";
import {recordNgoViews} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {getPlatformSettings} from "@/services/settingsService";
// import * as Sentry from "@sentry/nextjs";

// Get all blood requests
export async function GET(req: Request) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!!!user?.organisationId) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

	const organisationRegions = await prisma.organisationRegion.findMany({
			select: {
				latitude: true,
				longitude: true,
			},
			where: {
				organisationId: user?.organisationId,
			},
		});

		const coordinates = organisationRegions
			.map((region) => ({
				lat: region.latitude,
				lon: region.longitude,
			}))
			.filter((c): c is { lat: number; lon: number } => c.lat != null && c.lon != null);

		// Get search param
		const {searchParams} = new URL(req.url);
		const search = searchParams.get("search")?.trim();

		// Requests sent through this NGO's own link are always theirs; open ones show when near a served area.
		// Ones sent to another NGO never show here.
		const values: (string | number)[] = [user.organisationId];
		// $1 also covers requests our team sent to this NGO from outside its area
		let ownConditions = `(r."organisationId" = $1 OR $1 = ANY(r."sharedNgoIds"))`;
		if (coordinates.length) {
			values.push((await getPlatformSettings()).requestRadiusKm * 1000); // $2: radius in metres
			const geoConditions = coordinates
				.map(({lat, lon}) => {
					values.push(lon, lat);
					return `ST_DWithin(r.location::geography, ST_SetSRID(ST_Point($${values.length - 1}, $${values.length}), 4326)::geography, $2)`;
				})
				.join(" OR ");
			ownConditions = `(${ownConditions} OR (r."organisationId" IS NULL AND (${geoConditions})))`;
		}

		// Add search filter if present
		let whereConditions = ownConditions;
		const paramIdx = values.length + 1;
		if (search) {
			whereConditions = `${ownConditions} AND (
				r."patientName" ILIKE $${paramIdx}
				OR r.hospital ILIKE $${paramIdx}
			)`;
			values.push(`%${search}%`);
		}

		// Build the final SQL query
		const sql = `
		   SELECT
			ra.activity AS "lastActivity",
			r.id,
			r."patientName",
			r.age,
			r.gender,
			r."patientAddress",
			r."relWRequester",
			r."hospitalRegNo",
			r."bloodGroup",
			r.urgency,
			r.reason,
			r.hospital,
			r."locationName",
			r."requirementDate",
			r.contact,
			r.notes,
			r."createdAt",
			r.latitude,
			r.longitude,
			r.units,
			(r."organisationId" IS NOT NULL OR $1 = ANY(r."sharedNgoIds")) AS "sentToYou",
			(SELECT COUNT(*)::int FROM "DonorAsk" a WHERE a."requestId" = r.id AND a."organisationId" = $1) AS "askedCount",
			(SELECT COUNT(*)::int FROM "DonorAsk" a WHERE a."requestId" = r.id AND a."organisationId" = $1 AND a.status = 'ACCEPTED'
				AND NOT EXISTS (SELECT 1 FROM "RequestDonors" x WHERE x."requestId" = a."requestId" AND x."donorId" = a."donorId")) AS "saidYesCount",
			COALESCE(
				json_agg(d) FILTER (WHERE d.id IS NOT NULL),
				'[]'
			) AS donors
			FROM "Request" r
			LEFT JOIN (
				SELECT DISTINCT ON ("requestId")
					"requestId",
					activity
				FROM "RequestActivity"
				ORDER BY "requestId", "createdAt" DESC
			) ra ON ra."requestId" = r.id
			LEFT JOIN "RequestDonors" rd ON rd."requestId" = r.id AND rd."organisationId" = $1
			LEFT JOIN "Donor" d ON d.id = rd."donorId"
			WHERE ${whereConditions}
			GROUP BY
			r.id,
			ra.activity
			ORDER BY "createdAt" DESC
		`;

		// Execute the query
		const requests = await prisma.$queryRawUnsafe(sql, ...values);

		// The team sees which NGOs have looked at a request
		const {organisationId, id: userId} = user;
		const openIds = (requests as {id: string; lastActivity: string | null}[]).filter((request) => isOpenRequest(request.lastActivity)).map((request) => request.id);
		runInBackground(() => recordNgoViews(openIds, organisationId, userId));

		/* eslint-disable @typescript-eslint/no-explicit-any */
		const transformedData = (requests as any[] | undefined)?.map((request: any) => ({
			...request,
			donors: (request?.donors as any[] | undefined)?.map((donor: any) => ({
				...donor,
				photo: donor.photo ? `${process.env.NEXT_PUBLIC_APP_URL}/api/s3/donors/${donor.photo}` : null,
			})),
		}));
		/* eslint-enable @typescript-eslint/no-explicit-any */

		return NextResponse.json({success: true, requests: transformedData}, {status: 200});
	} catch (error) {
		console.error(error);
		// Sentry.captureException(error);
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}
