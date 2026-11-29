import {prisma} from "../../../prisma/prisma";
import {notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {getPlatformSettings} from "@/services/settingsService";
import {runInBackground} from "@/services/messaging/background";
import {emailRequestFulfilled} from "@/services/messaging/emails";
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

// New blood request: alert approved NGOs covering a region within the request radius (same rule as their Requests page)
export async function notifyNearbyNgosOfRequest(requestId: string) {
	try {
		const {requestRadiusKm} = await getPlatformSettings();
		const rows = await prisma.$queryRaw<{id: string}[]>`
			SELECT DISTINCT o.id
			FROM "Organisation" o
			JOIN "OrganisationRegion" g ON g."organisationId" = o.id
			JOIN "Request" r ON r.id = ${requestId}
			WHERE o."approvedAt" IS NOT NULL AND ST_DWithin(r.location, g.location, ${requestRadiusKm * 1000})
		`;
		if (!rows.length) return;

		const request = await prisma.request.findUnique({where: {id: requestId}, select: {bloodGroup: true, units: true, hospital: true, urgency: true}});
		await Promise.all(
			rows.map((row) =>
				notifyOrganisation(row.id, {
					type: "NEW_REQUEST_NEARBY",
					title: `${request?.urgency === "high" ? "Urgent: " : ""}${request?.bloodGroup ?? ""} blood needed near you`,
					message: `${request?.units ?? "-"} unit(s) at ${request?.hospital ?? "a hospital"}.`,
					link: "/ngo/requests",
				}),
			),
		);
		runInBackground(() => waNewRequestToNgos(requestId, rows.map((row) => row.id)));
	} catch (error) {
		console.error("notifyNearbyNgosOfRequest failed:", error);
	}
}
