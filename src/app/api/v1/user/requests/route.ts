import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {requestSchema} from "@/validationSchema/requestSchema";
import dayjs from "dayjs";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {createRequestActivity} from "@/services/requestActivityService";
import {sendOutRequest} from "@/services/messaging/requestMessages";
import {getNgoIdsNear} from "@/services/requestCoverageService";
import {recordRequestEvent} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {emailRequestReceived} from "@/services/messaging/requestEmails";

// Get all request & activities for the authenticated user
export async function GET(request: NextRequest) {
	const searchParams = request.nextUrl.searchParams;
	const statusQuery = searchParams.get("status");

	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		let requestsWithActivities = await prisma.request.findMany({
			where: {
				userId: user.id,
			},
			// For our team only
			omit: {sharedNgoIds: true, assignedToId: true},
			include: {
				RequestActivity: {
					orderBy: {
						createdAt: "desc",
					},
				},
				DonationProof: {select: {reviewStatus: true}},
			},
			orderBy: {
				createdAt: "desc",
			},
		});

		requestsWithActivities = requestsWithActivities.map((item) => {
			return {
				...item,
				status: item.RequestActivity[0]?.activity ?? "UNKNOWN",
			};
		});

		// needs-proof: a donor is confirmed, or the uploaded proof was rejected and a new one is needed
		if (statusQuery === "needs-proof") {
			requestsWithActivities = requestsWithActivities.filter((item) => {
				const latest = item.RequestActivity[0]?.activity;
				return latest === "DONORS_ASSIGNED" || (latest === "REQUEST_CLOSED" && item.DonationProof.length > 0 && item.DonationProof.every((proof) => proof.reviewStatus === "REJECTED"));
			});
		}

		return NextResponse.json({success: true, requests: requestsWithActivities}, {status: 200});
	} catch (error) {
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}

// Create a new request
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		// For Testing --------------------
		// const user = {
		// 	id: "cmakm6d4e0002nikgfrika6j2",
		// };

		const parsedData = await req.json();

		const datePart = dayjs(parsedData?.requirementDate).format("YYYY-MM-DD");
		const timePart = dayjs(parsedData?.requirementTime).format("HH:mm:ss");
		const combinedDateTime = dayjs(`${datePart}T${timePart}`);
		const requirementDateTime = combinedDateTime.toDate();

		const validationResult = requestSchema.safeParse(parsedData);

		if (!validationResult.success) {
			// Return structured, field-level validation errors using Zod's flatten()
			const flattened = validationResult.error.flatten();

			return NextResponse.json(
				{
					success: false,
					errors: flattened.fieldErrors,
					formErrors: flattened.formErrors,
				},
				{status: 400},
			);
		}

		// An hour of slack for "needed now"
		if (dayjs(requirementDateTime).isBefore(dayjs().subtract(1, "hour"))) {
			return NextResponse.json({error: "The date and time needed have already passed. Please choose a later time."}, {status: 400});
		}

		// Sent through an NGO's own link: it goes to that NGO only
		const {organisationId} = validationResult.data;
		if (organisationId) {
			const ngo = await prisma.organisation.findFirst({where: {id: organisationId, approvedAt: {not: null}}, select: {id: true}});
			if (!ngo) return NextResponse.json({error: "This NGO can't take requests right now. Please send your request to the NGOs near the hospital instead."}, {status: 400});
		}

		// WhatsApp consent from the request form (sent to the contact number)
		if (typeof parsedData?.whatsappOptIn === "boolean" && parsedData.whatsappOptIn !== user.whatsappOptIn) {
			await prisma.user.update({where: {id: user.id}, data: {whatsappOptIn: parsedData.whatsappOptIn, whatsappOptInAt: parsedData.whatsappOptIn ? new Date() : null}});
		}

		const newRequest = await prisma.request.create({
			data: {
				...validationResult.data,
				requirementDate: requirementDateTime,
				userId: user.id,
			},
		});

		await prisma.$executeRaw`
            UPDATE "Request"
            SET location = ST_SetSRID(ST_MakePoint(${parsedData.longitude}, ${parsedData.latitude}), 4326)
            WHERE id = ${newRequest.id}
        `;

		const {error: activityError, response: activityResponse} = await createRequestActivity({requestId: newRequest.id, activity: "REQUEST_SENT"});
		if (activityError) return activityResponse;

		await recordRequestEvent({requestId: newRequest.id, type: "SENT", actor: {type: "REQUESTER", id: user.id}, organisationId});

		// Alert the chosen NGO, or those covering this area (after the location is saved), and our team
		const ngoCount = organisationId ? 1 : (await getNgoIdsNear(validationResult.data.latitude, validationResult.data.longitude)).length;
		runInBackground(() => sendOutRequest(newRequest.id, "new"));
		runInBackground(() => emailRequestReceived(newRequest.id, ngoCount));

		return NextResponse.json({success: true, request: newRequest, ngoCount}, {status: 201});
	} catch (error) {
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}
