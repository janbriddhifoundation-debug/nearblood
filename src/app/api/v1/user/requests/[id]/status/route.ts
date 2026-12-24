import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getLatestActivity} from "@/services/ngoRequestService";
import {getNgoIdsNear} from "@/services/requestCoverageService";
import {getInvolvedNgoIds, standDownDonors} from "@/services/requestLifecycleService";
import {notifyOrganisation} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {notifyNearbyNgosOfRequest, notifyNoNgoForRequest} from "@/services/messaging/requestMessages";
import {requestStatusSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// The requester picks a new date (also reopens an expired request) or closes the request without a donation
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = requestStatusSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const request = await prisma.request.findFirst({where: {id, userId: user.id}, select: {id: true, latitude: true, longitude: true, organisationId: true}});
		if (!request) return NextResponse.json({error: "Request not found"}, {status: 404});
		const status = await getLatestActivity(id);
		const body = validationResult.data;

		if (body.action === "new_date") {
			if (status !== "REQUEST_SENT" && status !== "REQUEST_EXPIRED") return NextResponse.json({error: "The date can't be changed now. Please call the NGO that confirmed your donor."}, {status: 409});

			await prisma.$transaction([
				prisma.request.update({where: {id}, data: {requirementDate: new Date(body.requirementDate)}}),
				// Answers were for the old date, so donors are asked again
				prisma.donorAsk.deleteMany({where: {requestId: id}}),
				...(status === "REQUEST_EXPIRED" ? [prisma.requestActivity.create({data: {requestId: id, activity: "REQUEST_SENT"}})] : []),
			]);
			const covered = !!request.organisationId || (request.latitude != null && request.longitude != null && (await getNgoIdsNear(request.latitude, request.longitude)).length > 0);
			runInBackground(() => (covered ? notifyNearbyNgosOfRequest(id) : notifyNoNgoForRequest(id)));
			return NextResponse.json({success: true}, {status: 200});
		}

		if (status !== "REQUEST_SENT" && status !== "DONORS_ASSIGNED") return NextResponse.json({error: "This request is already closed"}, {status: 409});
		await prisma.requestActivity.create({data: {requestId: id, activity: "REQUEST_CANCELLED"}});

		const why = body.reason === "found_elsewhere" ? "The family found blood elsewhere." : "Blood is no longer needed.";
		for (const organisationId of await getInvolvedNgoIds(id)) {
			await notifyOrganisation(organisationId, {type: "REQUEST_CANCELLED", title: `Request ${id} closed by the requester`, message: `${why} Your donors have been told.`, link: "/ngo/requests"});
		}
		const donors = await prisma.requestDonors.findMany({where: {requestId: id, donorId: {not: null}}, select: {donorId: true}});
		runInBackground(() => standDownDonors(id, donors.map((donor) => donor.donorId!)));

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
