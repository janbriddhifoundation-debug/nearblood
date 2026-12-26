import {NextResponse} from "next/server";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {prisma} from "../../../../../../../prisma/prisma";
import {getRequestNgoIds} from "@/services/requestCoverageService";

// Get all request
export async function GET(_request: Request, props: {params: Promise<{id: string}>}) {
	const params = await props.params;
	const {id} = params;
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const requestWithActivity = await prisma.request.findFirst({
			where: {
				userId: user.id,
				id,
			},
			include: {
				RequestActivity: {
					select: {
						activity: true,
						createdAt: true,
					},
					take: 1,
					orderBy: {
						createdAt: "desc",
					},
				},
				Organisation: {select: {name: true}},
				DonationProof: {
					select: {
						filekey: true,
						reviewStatus: true,
					},
				},
				RequestDonors: {
					include: {
						Donor: {
							select: {
								id: true,
								name: true,
								gender: true,
								phone: true,
								bloodGroup: true,
								address: true,
								photo: true,
							},
						},
						Organisation: {
							select: {
								id: true,
								name: true,
								type: true,
								regNo: true,
								address: true,
								website: true,
							},
						},
					},
				},
			},
		});

		// Still waiting and sent to the area: is there any NGO there to answer it?
		const waiting = requestWithActivity?.RequestActivity?.[0]?.activity === "REQUEST_SENT" && !requestWithActivity.organisationId;
		const noNgoNearby = waiting && requestWithActivity.latitude != null && requestWithActivity.longitude != null ? (await getRequestNgoIds(requestWithActivity)).length === 0 : false;

		const transformedRequest = {
			...requestWithActivity,
			// For our team only
			sharedNgoIds: undefined,
			assignedToId: undefined,
			noNgoNearby,
			proofRejected: !!requestWithActivity?.DonationProof?.length && requestWithActivity.DonationProof.every((proof) => proof.reviewStatus === "REJECTED"),
			DonationProof: requestWithActivity?.DonationProof?.map((proof) => ({
				url: `${process.env.NEXT_PUBLIC_APP_URL}/api/s3/donation-proof/${proof.filekey}`,
			})),
			RequestDonors: requestWithActivity?.RequestDonors?.map((rd) => ({
				...rd,
				Donor: {
					...rd.Donor,
					photo: rd.Donor?.photo ? `${process.env.NEXT_PUBLIC_APP_URL}/api/s3/donors/${rd.Donor.photo}` : null,
				},
			})),
			status: requestWithActivity?.RequestActivity?.[0]?.activity ?? "UNKNOWN",
		};

		return NextResponse.json({success: true, request: transformedRequest}, {status: 200});
	} catch (error) {
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}
