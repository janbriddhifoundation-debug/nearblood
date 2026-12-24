import {prisma} from "../../../prisma/prisma";
import {notifyAdmins, notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {getNgoIdsNear} from "@/services/requestCoverageService";
import {runInBackground} from "@/services/messaging/background";
import {emailRequestFulfilled} from "@/services/messaging/emails";
import {emailNewRequestToNgo} from "@/services/messaging/requestEmails";
import {waNewRequestToNgos, waRequestFulfilled} from "@/services/messaging/whatsappMessages";

// A request was closed by the NGO uploading proof: tell the requester and invite them to thank the NGO.
export async function notifyRequestFulfilled(requestId: string) {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true}});
		if (!request) return;

		await notifyUsers([request.userId], {
			type: "REQUEST_FULFILLED",
			title: "Your blood request is fulfilled",
			message: "Thank you for using NearBlood. You can thank the NGO that found your donors.",
			link: `/user/request/${request.id}/donate`,
		});
		runInBackground(() => emailRequestFulfilled(request.id));
		runInBackground(() => waRequestFulfilled(request.id));
	} catch (error) {
		console.error("notifyRequestFulfilled failed:", error);
	}
}

// New blood request: alert the NGO whose link was used, or else every approved NGO covering the hospital (same rule as their Requests page)
export async function notifyNearbyNgosOfRequest(requestId: string) {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {bloodGroup: true, units: true, hospital: true, urgency: true, organisationId: true, latitude: true, longitude: true}});
		if (!request) return;

		const direct = !!request.organisationId;
		const ngoIds = request.organisationId ? [request.organisationId] : request.latitude != null && request.longitude != null ? await getNgoIdsNear(request.latitude, request.longitude) : [];
		if (!ngoIds.length) return;

		await Promise.all(
			ngoIds.map((ngoId) =>
				notifyOrganisation(ngoId, {
					type: "NEW_REQUEST_NEARBY",
					title: `${request.urgency === "high" ? "Urgent: " : ""}${request.bloodGroup ?? ""} blood ${direct ? "request sent to you" : "needed near you"}`,
					message: `${request.units ?? "-"} unit(s) at ${request.hospital ?? "a hospital"}.`,
					link: "/ngo/requests",
				}),
			),
		);
		runInBackground(() => waNewRequestToNgos(requestId, ngoIds));
		runInBackground(async () => {
			for (const ngoId of ngoIds) await emailNewRequestToNgo(requestId, ngoId);
		});
	} catch (error) {
		console.error("notifyNearbyNgosOfRequest failed:", error);
	}
}

// No NGO works near the hospital: tell our team, so the request isn't left with nobody
export async function notifyNoNgoForRequest(requestId: string) {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {bloodGroup: true, units: true, hospital: true, locationName: true, urgency: true}});
		if (!request) return;
		await notifyAdmins({
			type: "REQUEST_NO_NGO",
			title: `${request.urgency === "high" ? "Urgent: " : ""}${request.bloodGroup ?? ""} request with no NGO nearby`,
			message: `${requestId}: ${request.units ?? "-"} unit(s) at ${request.hospital ?? "a hospital"}, ${(request.locationName ?? "").split(",").slice(0, 3).join(",")}. No NGO covers this area.`,
			link: "/admin/blood-request-monitoring",
		});
	} catch (error) {
		console.error("notifyNoNgoForRequest failed:", error);
	}
}
