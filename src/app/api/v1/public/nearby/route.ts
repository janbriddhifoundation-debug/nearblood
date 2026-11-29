import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getPlatformSettings} from "@/services/settingsService";
import {getNgoLogoUrl} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TNgoRow = {id: string; name: string | null; type: string | null; logoFilekey: string | null; areas: string | null; distanceKm: number; activeDonors: bigint};
type TCampRow = {id: string; eventName: string; eventDate: Date; venueName: string | null; imageFilekey: string | null; donorsRequired: number | null; registeredDonors: number; status: string; isFeatured: boolean; organisationName: string | null; logoFilekey: string | null; distanceKm: number};

// Town / city name for the visitor's location (LocationIQ reverse geocoding). Best effort: null on any problem.
async function getPlaceName(latitude: number, longitude: number): Promise<string | null> {
	const key = process.env.NEXT_PUBLIC_LOCATIONIQ_KEY;
	if (!key) return null;
	try {
		const url = `https://us1.locationiq.com/v1/reverse?key=${encodeURIComponent(key)}&lat=${latitude}&lon=${longitude}&format=json&zoom=12&accept-language=en`;
		const response = await fetch(url, {signal: AbortSignal.timeout(3000), next: {revalidate: 86400}});
		if (!response.ok) return null;
		const {address} = (await response.json()) as {address?: Record<string, string>};
		return address?.city ?? address?.town ?? address?.village ?? address?.suburb ?? address?.state_district ?? address?.county ?? address?.state ?? null;
	} catch {
		return null;
	}
}

// Home page "near you": approved NGOs covering an area close to the visitor, and upcoming camps nearby.
// The visitor's location comes from their browser and is not stored.
export async function GET(req: NextRequest) {
	try {
		const latitude = Number(req.nextUrl.searchParams.get("lat"));
		const longitude = Number(req.nextUrl.searchParams.get("lon"));

		if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
			return NextResponse.json({error: "Location is required"}, {status: 400});
		}

		const placePromise = getPlaceName(latitude, longitude);
		const {nearbyNgoRadiusKm} = await getPlatformSettings();
		// Look wider for camps, and widen the NGO search if nothing is close
		const ngoRadiusMeters = nearbyNgoRadiusKm * 1000;
		const wideRadiusMeters = Math.max(nearbyNgoRadiusKm * 4, 100) * 1000;

		const ngoQuery = (radius: number) => prisma.$queryRaw<TNgoRow[]>`
			SELECT o.id, o.name, o.type, o."logoFilekey",
				string_agg(DISTINCT split_part(g."locationName", ',', 1), ', ') AS areas,
				MIN(ST_Distance(g.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography)) / 1000 AS "distanceKm",
				(SELECT COUNT(*) FROM "Donor" d WHERE d."organisationId" = o.id AND d.status = 'APPROVED') AS "activeDonors"
			FROM "Organisation" o
			JOIN "OrganisationRegion" g ON g."organisationId" = o.id
			WHERE o."approvedAt" IS NOT NULL AND ST_DWithin(g.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography, ${radius})
			GROUP BY o.id
			ORDER BY "distanceKm" ASC
			LIMIT 12
		`;

		let ngos = await ngoQuery(ngoRadiusMeters);
		const widened = ngos.length === 0;
		if (widened) ngos = await ngoQuery(wideRadiusMeters);

		const camps = await prisma.$queryRaw<TCampRow[]>`
			SELECT e.id, e."eventName", e."eventDate", e."venueName", e."imageFilekey", e."donorsRequired", e."registeredDonors", e.status::text AS status, e."isFeatured",
				o.name AS "organisationName", o."logoFilekey",
				ST_Distance(e.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography) / 1000 AS "distanceKm"
			FROM "NgoEvent" e
			JOIN "Organisation" o ON o.id = e."organisationId"
			WHERE o."approvedAt" IS NOT NULL AND e.status IN ('ACTIVE', 'ONGOING') AND e."eventDate" >= CURRENT_DATE
				AND ST_DWithin(e.location, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography, ${wideRadiusMeters})
			ORDER BY e."eventDate" ASC
			LIMIT 6
		`;

		return NextResponse.json(
			{
				success: true,
				place: await placePromise,
				radiusKm: widened ? wideRadiusMeters / 1000 : nearbyNgoRadiusKm,
				ngos: ngos.map(({logoFilekey, activeDonors, distanceKm, ...ngo}) => ({...ngo, logoUrl: getNgoLogoUrl(logoFilekey), activeDonors: Number(activeDonors), distanceKm: Math.round(Number(distanceKm) * 10) / 10})),
				camps: camps.map(({logoFilekey, imageFilekey, distanceKm, eventDate, ...camp}) => ({
					...camp,
					eventDate: eventDate.toISOString(),
					organisationLogoUrl: getNgoLogoUrl(logoFilekey),
					imageUrl: imageFilekey ? `/api/s3/ngo-events/${imageFilekey}` : null,
					distanceKm: Math.round(Number(distanceKm) * 10) / 10,
				})),
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
