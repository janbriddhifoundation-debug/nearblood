import {prisma} from "../../prisma/prisma";
import {getPlatformSettings} from "@/services/settingsService";

// Approved NGOs serving a place within the request radius: the same rule that decides who sees and is alerted to a request.
export async function getNgoIdsNear(latitude: number, longitude: number): Promise<string[]> {
	const {requestRadiusKm} = await getPlatformSettings();
	const rows = await prisma.$queryRaw<{id: string}[]>`
		SELECT DISTINCT o.id
		FROM "Organisation" o
		JOIN "OrganisationRegion" g ON g."organisationId" = o.id
		WHERE o."approvedAt" IS NOT NULL AND ST_DWithin(g.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography, ${requestRadiusKm * 1000})
	`;
	return rows.map((row) => row.id);
}

type TRequestPlace = {organisationId: string | null; sharedNgoIds: string[]; latitude: number | null; longitude: number | null};

// Every NGO a request goes to: only the one whose link was used, or else those nearby plus any our team added
export async function getRequestNgoIds(request: TRequestPlace): Promise<string[]> {
	if (request.organisationId) return [request.organisationId];
	const near = request.latitude != null && request.longitude != null ? await getNgoIdsNear(request.latitude, request.longitude) : [];
	return [...new Set([...near, ...request.sharedNgoIds])];
}
