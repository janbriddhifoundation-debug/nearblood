import {NextResponse} from "next/server";
import {Donor} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {isPersonalRole} from "@/utils/roleRoutes";
import {getPlatformSettings} from "@/services/settingsService";
import {notifyOrganisation, notifyUsers} from "@/services/notificationService";

type TGetActiveDonorResult = {error: true; response: NextResponse; donor: null} | {error: false; donor: Donor; response?: undefined};

// Resolves the donor profile linked to the signed-in personal account.
// Pass requireApproved=false for onboarding routes that pending/rejected donors may call.
export async function getActiveDonor({requireApproved = true}: {requireApproved?: boolean} = {}): Promise<TGetActiveDonorResult> {
	const {error, response, user} = await getActiveUser();
	if (error) return {error: true, response, donor: null};

	if (!isPersonalRole(user.role)) {
		return {error: true, response: NextResponse.json({error: "Only personal accounts can have a donor profile"}, {status: 403}), donor: null};
	}

	const donor = await prisma.donor.findUnique({where: {userId: user.id}});

	if (!donor) {
		return {error: true, response: NextResponse.json({error: "Donor profile not found"}, {status: 404}), donor: null};
	}

	if (requireApproved && donor.status !== "APPROVED") {
		return {error: true, response: NextResponse.json({error: "Your donor profile is waiting for NGO approval"}, {status: 403}), donor: null};
	}

	return {error: false, donor};
}

// Writes the PostGIS point for a donor (Prisma can't write geography columns)
export async function setDonorLocation(donorId: string, latitude: number, longitude: number) {
	await prisma.$executeRaw`
		UPDATE "Donor"
		SET location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)
		WHERE id = ${donorId}
	`;
}

export function getDonorPhotoUrl(photo?: string | null): string | null {
	return photo ? `${process.env.NEXT_PUBLIC_APP_URL}/api/s3/donors/${photo}` : null;
}

// Waiting list: donors who signed up where no NGO worked yet (organisationId null, PENDING).
// When an NGO covering their area is approved or adds an area, they move to that NGO's pending list
// (same rule as the sign-up picker: a served area within the nearby radius, or one that names the donor's place).
export async function matchWaitingDonors(organisationId: string): Promise<number> {
	try {
		const {nearbyNgoRadiusKm} = await getPlatformSettings();
		const matched = await prisma.$queryRaw<{id: string; userId: string | null; name: string | null; bloodGroup: string | null}[]>`
			UPDATE "Donor" d SET "organisationId" = ${organisationId}, "updatedAt" = now()
			FROM "Organisation" o
			WHERE o.id = ${organisationId} AND o."approvedAt" IS NOT NULL
				AND d."organisationId" IS NULL AND d.status = 'PENDING'
				AND EXISTS (
					SELECT 1 FROM "OrganisationRegion" r
					WHERE r."organisationId" = o.id AND (
						(d.location IS NOT NULL AND r.location IS NOT NULL AND ST_DWithin(r.location, d.location, ${nearbyNgoRadiusKm * 1000}))
						OR (length(split_part(r."locationName", ',', 1)) > 2 AND d."locationName" ILIKE '%' || trim(split_part(r."locationName", ',', 1)) || '%')
					)
				)
			RETURNING d.id, d."userId", d.name, d."bloodGroup"
		`;
		if (!matched.length) return 0;

		const organisation = await prisma.organisation.findUnique({where: {id: organisationId}, select: {name: true}});
		await notifyOrganisation(organisationId, {
			type: "DONOR_SIGNUP",
			title: matched.length === 1 ? "A donor near you is waiting to join" : `${matched.length} donors near you are waiting to join`,
			message: `${matched.map((donor) => `${donor.name ?? "Donor"} (${donor.bloodGroup ?? "-"})`).join(", ")} signed up before an NGO covered their area. Please review them.`,
			link: "/ngo/donors",
		});
		await notifyUsers(
			matched.map((donor) => donor.userId),
			{type: "DONOR_MATCHED", title: `${organisation?.name ?? "An NGO"} now works in your area`, message: "Your donor application has been sent to them. They will verify your details and may call you.", link: "/donor/awaiting-approval"},
		);
		return matched.length;
	} catch (error) {
		console.error("Matching waiting donors failed:", error);
		return 0;
	}
}
