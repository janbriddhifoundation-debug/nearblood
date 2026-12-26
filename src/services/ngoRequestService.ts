import crypto from "crypto";
import dayjs from "dayjs";
import {NextResponse} from "next/server";
import {prisma} from "../../prisma/prisma";
import {COMPATIBLE_DONOR_GROUPS} from "@/data/Others";
import {isPlaceholderEmail} from "@/data/PhoneLogin";
import {isOpenRequest} from "@/data/RequestStatus";
import {getNgoIdsNear} from "@/services/requestCoverageService";
import {getDonationGapDays, getPlatformSettings} from "@/services/settingsService";
import {getDonorPhotoUrl} from "@/services/donorService";

export const createAskToken = () => crypto.randomBytes(24).toString("hex");

export async function getLatestActivity(requestId: string) {
	const latest = await prisma.requestActivity.findFirst({where: {requestId}, orderBy: {createdAt: "desc"}, select: {activity: true}});
	return latest?.activity ?? null;
}

async function findNgoRequest(requestId: string, organisationId: string) {
	const request = await prisma.request.findUnique({
		where: {id: requestId},
		select: {id: true, userId: true, bloodGroup: true, units: true, hospital: true, locationName: true, requirementDate: true, latitude: true, longitude: true, organisationId: true, sharedNgoIds: true},
	});
	if (!request) return null;

	// Sent through an NGO's own link: that NGO only
	if (request.organisationId) return request.organisationId === organisationId ? request : null;

	const alreadyHelping = await prisma.requestDonors.count({where: {requestId, organisationId}});
	if (alreadyHelping || request.sharedNgoIds.includes(organisationId)) return request;
	if (request.latitude == null || request.longitude == null) return null;
	return (await getNgoIdsNear(request.latitude, request.longitude)).includes(organisationId) ? request : null;
}

// A request this NGO may work on (its own, or an open one near it). openOnly: also refuse finished requests.
export async function getNgoRequest(requestId: string, organisationId: string, {openOnly = false}: {openOnly?: boolean} = {}) {
	const request = await findNgoRequest(requestId, organisationId);
	if (!request) return {error: true as const, response: NextResponse.json({error: "Request not found, or it was sent to another NGO"}, {status: 404})};

	const status = await getLatestActivity(requestId);
	if (openOnly && !isOpenRequest(status)) {
		return {error: true as const, response: NextResponse.json({error: "This request is no longer open"}, {status: 409})};
	}
	return {error: false as const, request, status};
}

export type TRequestDonorOption = {
	id: string;
	name: string | null;
	phone: string | null;
	bloodGroup: string | null;
	address: string | null;
	photo: string | null;
	hasEmail: boolean;
	// Blood group can be given to this patient
	matches: boolean;
	isAvailable: boolean;
	lastDonatedAt: Date | null;
	// Still inside the gap between donations on the needed date
	tooSoonUntil: Date | null;
	askStatus: "ASKED" | "ACCEPTED" | "DECLINED" | null;
	respondedAt: Date | null;
	confirmed: boolean;
};

// Every approved donor of the NGO, with what matters for this request
export async function getDonorOptions(request: {id: string; bloodGroup: string | null; requirementDate: Date | null}, organisationId: string): Promise<TRequestDonorOption[]> {
	const [donors, settings] = await Promise.all([
		prisma.donor.findMany({
			where: {organisationId, status: "APPROVED"},
			orderBy: {name: "asc"},
			select: {
				id: true,
				name: true,
				phone: true,
				email: true,
				gender: true,
				bloodGroup: true,
				address: true,
				photo: true,
				isAvailable: true,
				lastDonatedAt: true,
				User: {select: {email: true}},
				DonorAsks: {where: {requestId: request.id}, select: {status: true, respondedAt: true}},
				RequestDonors: {where: {requestId: request.id}, select: {id: true}},
			},
		}),
		getPlatformSettings(),
	]);

	const compatible = COMPATIBLE_DONOR_GROUPS[request.bloodGroup ?? ""] ?? [];
	// Judge the gap on the day blood is needed
	const neededAt = request.requirementDate && dayjs(request.requirementDate).isAfter(dayjs()) ? dayjs(request.requirementDate) : dayjs();

	const options = donors.map((donor) => {
		const eligibleFrom = donor.lastDonatedAt ? dayjs(donor.lastDonatedAt).add(getDonationGapDays(settings, donor.gender), "day") : null;
		const email = donor.User?.email ?? donor.email;
		return {
			id: donor.id,
			name: donor.name,
			phone: donor.phone,
			bloodGroup: donor.bloodGroup,
			address: donor.address,
			photo: getDonorPhotoUrl(donor.photo),
			hasEmail: !!email && !isPlaceholderEmail(email),
			matches: compatible.includes(donor.bloodGroup ?? ""),
			isAvailable: donor.isAvailable,
			lastDonatedAt: donor.lastDonatedAt,
			tooSoonUntil: eligibleFrom?.isAfter(neededAt) ? eligibleFrom.toDate() : null,
			askStatus: donor.DonorAsks[0]?.status ?? null,
			respondedAt: donor.DonorAsks[0]?.respondedAt ?? null,
			confirmed: donor.RequestDonors.length > 0,
		};
	});

	// Confirmed, then those who said yes, then exact group, then other matching groups
	const rank = (donor: TRequestDonorOption) => (donor.confirmed ? 0 : donor.askStatus === "ACCEPTED" ? 1 : donor.bloodGroup === request.bloodGroup ? 2 : donor.matches ? 3 : 4);
	return options.sort((a, b) => rank(a) - rank(b));
}
