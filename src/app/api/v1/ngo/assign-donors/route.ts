import {NextRequest, NextResponse} from "next/server";
import * as Sentry from "@sentry/nextjs";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {createRequestActivity} from "@/services/requestActivityService";
import {getDonorOptions, getLatestActivity, getNgoRequest} from "@/services/ngoRequestService";
import {standDownDonors} from "@/services/requestLifecycleService";
import {notifyDonors, notifyUsers} from "@/services/notificationService";
import {recordRequestEvent, recordRequestEvents} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {emailDonorConfirmed, emailDonorsConfirmed} from "@/services/messaging/requestEmails";
import {waDonorsAssigned} from "@/services/messaging/whatsappMessages";

const confirmSchema = z.object({
	requestId: z.string().min(1),
	donorIds: z.array(z.string().min(1)).min(1, "Choose at least one donor").max(50),
	// The NGO's phone number goes out on WhatsApp only when it says so for this request
	sharePhone: z.boolean().default(false),
});
const removeSchema = z.object({requestId: z.string().min(1), donorId: z.string().min(1)});

// Confirm donors who agreed (by the emailed link, or on the phone). Only now does the requester see them.
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		const organisationId = user.organisationId;

		const validationResult = confirmSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: validationResult.error.issues[0].message}, {status: 400});
		const {requestId, sharePhone} = validationResult.data;
		const donorIds = [...new Set(validationResult.data.donorIds)];

		const found = await getNgoRequest(requestId, organisationId, {openOnly: true});
		if (found.error) return found.response;

		// Only this NGO's approved donors, and never one who donated too recently
		const options = new Map((await getDonorOptions(found.request, organisationId)).map((donor) => [donor.id, donor]));
		if (donorIds.some((id) => !options.has(id))) return NextResponse.json({error: "Some selected donors are not approved donors of your organisation"}, {status: 400});
		const tooSoon = donorIds.map((id) => options.get(id)!).find((donor) => donor.tooSoonUntil);
		if (tooSoon) return NextResponse.json({error: `${tooSoon.name ?? "This donor"} donated recently and can't safely give again yet`}, {status: 400});

		const newIds = donorIds.filter((id) => !options.get(id)!.confirmed);
		if (!newIds.length) return NextResponse.json({error: "Already confirmed"}, {status: 409});

		const now = new Date();
		await prisma.requestDonors.createMany({data: newIds.map((donorId) => ({donorId, requestId, organisationId, createdAt: now, updatedAt: now})), skipDuplicates: true});

		await recordRequestEvents(newIds.map((donorId) => ({requestId, type: "DONOR_CONFIRMED", actor: {type: "NGO", id: user.id}, organisationId, donorId})));

		if (found.status === "REQUEST_SENT") {
			const {error: activityError, response: activityResponse} = await createRequestActivity({requestId, activity: "DONORS_ASSIGNED"});
			if (activityError) return activityResponse;
		}

		if (sharePhone) runInBackground(() => waDonorsAssigned(requestId, newIds, organisationId));
		runInBackground(async () => {
			await emailDonorsConfirmed(requestId, organisationId, newIds.length);
			for (const donorId of newIds) await emailDonorConfirmed(requestId, donorId);
		});

		await notifyDonors(newIds, {type: "DONOR_ASSIGNED", title: "You're confirmed to donate", message: `At ${found.request.hospital ?? "the hospital"}. Your NGO will contact you with the details.`, link: "/donor/donations", requestId});
		// The requester hears even when WhatsApp is off
		await notifyUsers([found.request.userId], {
			type: "DONORS_FOUND",
			title: `${newIds.length} donor${newIds.length > 1 ? "s" : ""} confirmed for your request`,
			message: "The NGO will contact you. After the donation, upload the proof so the donors get their certificates.",
			link: `/user/request/${requestId}`,
			requestId,
		});

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		console.error(error);
		Sentry.captureException(error);
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Take a confirmed donor off a request (they can't come). With nobody left, the request goes back to finding a donor.
export async function DELETE(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const validationResult = removeSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Choose a donor"}, {status: 400});
		const {requestId, donorId} = validationResult.data;

		const found = await getNgoRequest(requestId, user.organisationId, {openOnly: true});
		if (found.error) return found.response;

		const {count} = await prisma.requestDonors.deleteMany({where: {requestId, donorId, organisationId: user.organisationId, DonationCertificate: {is: null}}});
		if (!count) return NextResponse.json({error: "This donor isn't on the request"}, {status: 404});
		await recordRequestEvent({requestId, type: "DONOR_REMOVED", actor: {type: "NGO", id: user.id}, organisationId: user.organisationId, donorId});
		// So they aren't shown as "said yes"
		await prisma.donorAsk.updateMany({where: {requestId, donorId}, data: {status: "DECLINED", respondedAt: new Date()}});

		const left = await prisma.requestDonors.count({where: {requestId}});
		if (!left && (await getLatestActivity(requestId)) === "DONORS_ASSIGNED") {
			await createRequestActivity({requestId, activity: "REQUEST_SENT"});
			await notifyUsers([found.request.userId], {type: "DONOR_REMOVED", title: "Your donor can't come", message: "The NGO is looking for another donor for your request.", link: `/user/request/${requestId}`, requestId});
		}
		runInBackground(() => standDownDonors(requestId, [donorId]));

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
