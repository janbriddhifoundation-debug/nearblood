import dayjs from "dayjs";
import {unstable_cache} from "next/cache";
import {prisma} from "../../prisma/prisma";
import {getNgoLogoUrl} from "@/data/Brand";

// Public NGO directory and profile pages. Public fields only: no contact person, phone, email, documents or bank details.

function areaName(locationName: string | null) {
	return (locationName ?? "").split(",")[0].trim();
}

const fetchPublicNgos = async () => {
	const ngos = await prisma.organisation.findMany({
		where: {approvedAt: {not: null}},
		orderBy: {name: "asc"},
		select: {
			id: true,
			name: true,
			type: true,
			logoFilekey: true,
			approvedAt: true,
			OrganisationRegion: {select: {locationName: true}},
			_count: {select: {Donor: {where: {status: "APPROVED"}}, NgoEvents: true}},
		},
	});

	return ngos.map((ngo) => ({
		id: ngo.id,
		name: ngo.name ?? "NGO",
		type: ngo.type,
		logoUrl: getNgoLogoUrl(ngo.logoFilekey),
		memberSince: ngo.approvedAt?.toISOString() ?? null,
		areas: [...new Set(ngo.OrganisationRegion.map((region) => areaName(region.locationName)).filter(Boolean))],
		activeDonors: ngo._count.Donor,
		camps: ngo._count.NgoEvents,
	}));
};

export type TPublicNgo = Awaited<ReturnType<typeof fetchPublicNgos>>[number];
export const getPublicNgos = unstable_cache(fetchPublicNgos, ["public-ngos-v1"], {revalidate: 300});

const fetchPublicNgo = async (id: string) => {
	const ngo = await prisma.organisation.findFirst({
		where: {id, approvedAt: {not: null}},
		select: {
			id: true,
			name: true,
			type: true,
			logoFilekey: true,
			estDate: true,
			website: true,
			address: true,
			approvedAt: true,
			OrganisationRegion: {select: {locationName: true, latitude: true, longitude: true}},
		},
	});
	if (!ngo) return null;

	const today = dayjs().startOf("day").toDate();
	const [activeDonors, donations, requestRows, campTotals, upcomingCamps, bloodGroups] = await Promise.all([
		prisma.donor.count({where: {organisationId: id, status: "APPROVED"}}),
		prisma.donationCertificate.count({where: {revokedAt: null, RequestDonor: {organisationId: id}}}),
		prisma.requestDonors.findMany({where: {organisationId: id}, distinct: ["requestId"], select: {requestId: true}}),
		prisma.ngoEvent.aggregate({where: {organisationId: id, eventDate: {lt: today}}, _count: {_all: true}, _sum: {unitsCollected: true}}),
		prisma.ngoEvent.findMany({
			where: {organisationId: id, eventDate: {gte: today}, status: {in: ["ACTIVE", "ONGOING"]}},
			orderBy: {eventDate: "asc"},
			take: 6,
			select: {id: true, eventName: true, eventDate: true, venueName: true, imageFilekey: true, donorsRequired: true, registeredDonors: true, status: true, isFeatured: true},
		}),
		prisma.donor.groupBy({by: ["bloodGroup"], where: {organisationId: id, status: "APPROVED"}, _count: {_all: true}}),
	]);

	return {
		id: ngo.id,
		name: ngo.name ?? "NGO",
		type: ngo.type,
		logoUrl: getNgoLogoUrl(ngo.logoFilekey),
		established: ngo.estDate ? dayjs(ngo.estDate).format("YYYY") : null,
		website: ngo.website,
		address: ngo.address,
		memberSince: ngo.approvedAt?.toISOString() ?? null,
		areas: [...new Set(ngo.OrganisationRegion.map((region) => areaName(region.locationName)).filter(Boolean))],
		mapPoints: ngo.OrganisationRegion.filter((region) => region.latitude != null && region.longitude != null).map((region) => ({
			lat: Math.round(region.latitude! * 100) / 100,
			lon: Math.round(region.longitude! * 100) / 100,
			area: (region.locationName ?? "").split(",").slice(0, 2).join(","),
			ngoId: ngo.id,
			ngoName: ngo.name ?? "NGO",
		})),
		stats: {
			activeDonors,
			donations,
			requestsServed: requestRows.length,
			campsHeld: campTotals._count._all,
			campUnits: campTotals._sum.unitsCollected ?? 0,
		},
		bloodGroups: Object.fromEntries(bloodGroups.map((row) => [row.bloodGroup ?? "Unknown", row._count._all])),
		upcomingCamps: upcomingCamps.map(({imageFilekey, eventDate, ...camp}) => ({
			...camp,
			eventDate: eventDate.toISOString(),
			imageUrl: imageFilekey ? `/api/s3/ngo-events/${imageFilekey}` : null,
			organisationName: ngo.name,
			organisationLogoUrl: getNgoLogoUrl(ngo.logoFilekey),
		})),
	};
};

export type TPublicNgoProfile = NonNullable<Awaited<ReturnType<typeof fetchPublicNgo>>>;
export const getPublicNgo = unstable_cache(fetchPublicNgo, ["public-ngo-v1"], {revalidate: 300});
