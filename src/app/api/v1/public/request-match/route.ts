import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getPlatformSettings} from "@/services/settingsService";
import {COMPATIBLE_DONOR_GROUPS, REQUEST_BLOOD_GROUPS} from "@/data/Others";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TMatchRow = {ngos: bigint; sameGroup: bigint; compatible: bigint};

// Home page quick request: how many verified NGOs cover the hospital and how many of their active donors match.
// Counts only (no names or contacts). Uses the same radius that decides which NGOs get the request.
export async function GET(req: NextRequest) {
	try {
		const latitude = Number(req.nextUrl.searchParams.get("lat"));
		const longitude = Number(req.nextUrl.searchParams.get("lon"));
		const bloodGroup = req.nextUrl.searchParams.get("bloodGroup") ?? "";

		if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
			return NextResponse.json({error: "Choose the hospital or area"}, {status: 400});
		}
		if (!REQUEST_BLOOD_GROUPS.includes(bloodGroup)) {
			return NextResponse.json({error: "Choose the blood group"}, {status: 400});
		}
		if (!rateLimit(`request-match:${clientIp(req.headers)}`, 30, 10 * 60 * 1000)) {
			return NextResponse.json({error: "Too many searches. Please wait a few minutes."}, {status: 429});
		}

		const {requestRadiusKm} = await getPlatformSettings();
		const compatible = COMPATIBLE_DONOR_GROUPS[bloodGroup];

		const [row] = await prisma.$queryRaw<TMatchRow[]>`
			WITH near AS (
				SELECT DISTINCT o.id
				FROM "Organisation" o
				JOIN "OrganisationRegion" g ON g."organisationId" = o.id
				WHERE o."approvedAt" IS NOT NULL AND ST_DWithin(g.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography, ${requestRadiusKm * 1000})
			)
			SELECT
				(SELECT COUNT(*) FROM near) AS ngos,
				(SELECT COUNT(*) FROM "Donor" d WHERE d."organisationId" IN (SELECT id FROM near) AND d.status = 'APPROVED' AND d."bloodGroup" = ${bloodGroup}) AS "sameGroup",
				(SELECT COUNT(*) FROM "Donor" d WHERE d."organisationId" IN (SELECT id FROM near) AND d.status = 'APPROVED' AND d."bloodGroup" = ANY(${compatible})) AS compatible
		`;

		return NextResponse.json(
			{success: true, ngos: Number(row?.ngos ?? 0), sameGroupDonors: Number(row?.sameGroup ?? 0), compatibleDonors: Number(row?.compatible ?? 0), radiusKm: requestRadiusKm},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
