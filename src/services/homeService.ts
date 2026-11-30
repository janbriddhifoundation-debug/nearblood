import dayjs from "dayjs";
import {unstable_cache} from "next/cache";
import {prisma} from "../../prisma/prisma";
import {getPublicSettings} from "@/services/settingsService";
import {getNgoLogoUrl, getSiteImageUrl} from "@/data/Brand";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";

// Everything the public home page shows. Only public-safe fields: NGO names/logos/areas, camp details,
// donors as "First L." with blood group, no contacts or photos.

export type TLeaderboardRow = {id: string; name: string; logoUrl: string | null; donations: number; campUnits: number; units: number; requestsServed: number; activeDonors: number; camps: number};

type TLeaderboardSqlRow = {id: string; name: string | null; logoFilekey: string | null; donations: bigint; campUnits: bigint | null; requestsServed: bigint; activeDonors: bigint; camps: bigint};

// Units = certified donations (1 unit each) + units collected at camps. Ranked by units, then active donors.
async function getLeaderboard(since: Date | null): Promise<TLeaderboardRow[]> {
	const from = since ?? new Date(0);
	const rows = await prisma.$queryRaw<TLeaderboardSqlRow[]>`
		SELECT o.id, o.name, o."logoFilekey",
			(SELECT COUNT(*) FROM "DonationCertificate" dc JOIN "RequestDonors" rd ON rd.id = dc."requestDonorId"
				WHERE rd."organisationId" = o.id AND dc."revokedAt" IS NULL AND dc."generatedAt" >= ${from}) AS donations,
			(SELECT COALESCE(SUM(e."unitsCollected"), 0) FROM "NgoEvent" e WHERE e."organisationId" = o.id AND e."eventDate" >= ${from}) AS "campUnits",
			(SELECT COUNT(DISTINCT rd."requestId") FROM "RequestDonors" rd JOIN "Request" r ON r.id = rd."requestId" WHERE rd."organisationId" = o.id AND r."createdAt" >= ${from}) AS "requestsServed",
			(SELECT COUNT(*) FROM "Donor" d WHERE d."organisationId" = o.id AND d.status = 'APPROVED') AS "activeDonors",
			(SELECT COUNT(*) FROM "NgoEvent" e WHERE e."organisationId" = o.id AND e."eventDate" >= ${from}) AS camps
		FROM "Organisation" o
		WHERE o."approvedAt" IS NOT NULL
	`;

	return rows
		.map((row) => {
			const donations = Number(row.donations);
			const campUnits = Number(row.campUnits ?? 0);
			return {id: row.id, name: row.name ?? "NGO", logoUrl: getNgoLogoUrl(row.logoFilekey), donations, campUnits, units: donations + campUnits, requestsServed: Number(row.requestsServed), activeDonors: Number(row.activeDonors), camps: Number(row.camps)};
		})
		// A period ranking only includes NGOs that did something in that period (donor counts aren't period-bound)
		.filter((row) => row.units > 0 || row.requestsServed > 0 || row.camps > 0 || (!since && row.activeDonors > 0))
		.sort((a, b) => b.units - a.units || b.requestsServed - a.requestsServed || b.activeDonors - a.activeDonors)
		.slice(0, 10);
}

function getDonorBadge(donations: number) {
	if (donations >= 10) return "Legend";
	if (donations >= 5) return "Lifesaver";
	if (donations >= 3) return "Hero";
	return "First drop";
}

const fetchHomeData = async () => {
	const startOfMonth = dayjs().startOf("month").toDate();
	const today = dayjs().startOf("day").toDate();

	// Three small batches: firing all ~14 queries at once can exhaust the connection pool on a slow link
	const [ngoCount, donorCount, fulfilledRows, certificateCount, areaRows, settings] = await Promise.all([
		prisma.organisation.count({where: {approvedAt: {not: null}}}),
		prisma.donor.count({where: {status: "APPROVED"}}),
		prisma.$queryRaw<{count: bigint}[]>`SELECT COUNT(DISTINCT ra."requestId") AS count FROM "RequestActivity" ra JOIN "Request" r ON r.id = ra."requestId" WHERE ra.activity = 'REQUEST_CLOSED' AND r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}`,
		prisma.donationCertificate.count({where: {revokedAt: null}}),
		prisma.$queryRaw<{count: bigint}[]>`SELECT COUNT(DISTINCT lower(trim(split_part(g."locationName", ',', 1)))) AS count FROM "OrganisationRegion" g JOIN "Organisation" o ON o.id = g."organisationId" WHERE o."approvedAt" IS NOT NULL`,
		getPublicSettings(),
	]);

	const [leaderboardAllTime, leaderboardMonth, recentCertificates, newNgos] = await Promise.all([
		getLeaderboard(null),
		getLeaderboard(startOfMonth),
		// Recent donors for the Wall of Heroes
		prisma.donationCertificate.findMany({
			where: {revokedAt: null, RequestDonor: {Donor: {showOnWall: true, status: "APPROVED"}}},
			orderBy: {generatedAt: "desc"},
			take: 40,
			select: {generatedAt: true, RequestDonor: {select: {Donor: {select: {id: true, name: true, bloodGroup: true, Organisation: {select: {name: true}}, _count: {select: {RequestDonors: {where: {DonationCertificate: {is: {revokedAt: null}}}}}}}}}}},
		}),
		prisma.organisation.findMany({where: {approvedAt: {not: null}}, orderBy: {approvedAt: "desc"}, take: 4, select: {id: true, name: true, logoFilekey: true, approvedAt: true}}),
	]);

	const [testimonials, supporters, mapRows, camps] = await Promise.all([
		prisma.testimonial.findMany({where: {isPublished: true}, orderBy: [{sortOrder: "asc"}, {createdAt: "desc"}], take: 12, select: {id: true, name: true, designation: true, quote: true, photoFilekey: true}}),
		prisma.siteSupporter.findMany({where: {isActive: true, showOnHomepage: true}, orderBy: [{sortOrder: "asc"}, {createdAt: "asc"}], select: {id: true, name: true, logoFilekey: true, websiteUrl: true}}),
		prisma.organisationRegion.findMany({
			where: {latitude: {not: null}, longitude: {not: null}, organisation: {approvedAt: {not: null}}},
			take: 1000,
			select: {latitude: true, longitude: true, locationName: true, organisation: {select: {id: true, name: true}}},
		}),
		prisma.ngoEvent.findMany({
			where: {eventDate: {gte: today}, status: {in: ["ACTIVE", "ONGOING"]}, Organisation: {approvedAt: {not: null}}},
			orderBy: [{isFeatured: "desc"}, {eventDate: "asc"}],
			take: 6,
			select: {id: true, eventName: true, purpose: true, eventDate: true, venueName: true, imageFilekey: true, donorsRequired: true, registeredDonors: true, status: true, isFeatured: true, Organisation: {select: {name: true, logoFilekey: true}}},
		}),
	]);

	// One card per donor, most recent first
	const seenDonors = new Set<string>();
	const heroDonors = recentCertificates
		.map((certificate) => certificate.RequestDonor.Donor)
		.filter((donor): donor is NonNullable<typeof donor> => {
			if (!donor || seenDonors.has(donor.id)) return false;
			seenDonors.add(donor.id);
			return true;
		})
		.slice(0, 12)
		.map((donor) => {
			const [first, ...rest] = (donor.name ?? "Donor").trim().split(/\s+/);
			const lastInitial = rest.length ? ` ${rest[rest.length - 1].charAt(0).toUpperCase()}.` : "";
			const donations = donor._count.RequestDonors;
			return {id: donor.id, displayName: `${first}${lastInitial}`, bloodGroup: donor.bloodGroup, ngoName: donor.Organisation?.name ?? null, donations, badge: getDonorBadge(donations)};
		});

	const topMonthIds = new Set(leaderboardMonth.slice(0, 3).map((row) => row.id));
	const heroNgos = [
		...leaderboardMonth.slice(0, 3).map((row) => ({id: row.id, name: row.name, logoUrl: row.logoUrl, badge: "Top this month", detail: `${row.units} unit(s) this month`})),
		...newNgos.filter((ngo) => !topMonthIds.has(ngo.id)).map((ngo) => ({id: ngo.id, name: ngo.name ?? "NGO", logoUrl: getNgoLogoUrl(ngo.logoFilekey), badge: "New partner", detail: `Joined ${dayjs(ngo.approvedAt).format("MMM YYYY")}`})),
	].slice(0, 6);

	return {
		stats: {
			ngos: ngoCount,
			donors: donorCount,
			requestsFulfilled: Number(fulfilledRows[0]?.count ?? 0),
			certificates: certificateCount,
			areas: Number(areaRows[0]?.count ?? 0),
		},
		leaderboard: {allTime: leaderboardAllTime, thisMonth: leaderboardMonth},
		heroes: {donors: heroDonors, ngos: heroNgos},
		testimonials: testimonials.map(({photoFilekey, ...testimonial}) => ({...testimonial, photoUrl: getSiteImageUrl(photoFilekey)})),
		supporters: supporters.map(({logoFilekey, ...supporter}) => ({...supporter, logoUrl: getSiteImageUrl(logoFilekey)})),
		// Round to ~1 km: shows where NGOs work without pin-pointing addresses
		mapPoints: mapRows.map((row) => ({lat: Math.round(row.latitude! * 100) / 100, lon: Math.round(row.longitude! * 100) / 100, area: row.locationName?.split(",").slice(0, 2).join(",") ?? "", ngoId: row.organisation.id, ngoName: row.organisation.name ?? "NGO"})),
		camps: camps.map(({Organisation, imageFilekey, ...camp}) => ({
			...camp,
			eventDate: camp.eventDate.toISOString(),
			organisationName: Organisation.name,
			organisationLogoUrl: getNgoLogoUrl(Organisation.logoFilekey),
			imageUrl: imageFilekey ? `/api/s3/ngo-events/${imageFilekey}` : null,
		})),
		settings: {requestsEnabled: settings.requestsEnabled, supportEmail: settings.supportEmail, supportPhone: settings.supportPhone},
		generatedAt: new Date().toISOString(),
	};
};

export type THomeData = Awaited<ReturnType<typeof fetchHomeData>>;

// Cached for 5 minutes across visitors
export const getHomeData = unstable_cache(fetchHomeData, ["home-data-v1"], {revalidate: 300});
