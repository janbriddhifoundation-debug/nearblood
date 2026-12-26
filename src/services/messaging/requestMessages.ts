import dayjs from "dayjs";
import {prisma} from "../../../prisma/prisma";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";
import {closeReasonLabel} from "@/data/RequestEvents";
import {notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {getRequestNgoIds} from "@/services/requestCoverageService";
import {getAlertedNgoIds, getInvolvedNgoIds, recordRequestEvent, recordRequestEvents, TRequestActor} from "@/services/requestEventService";
import {getPlatformSettings} from "@/services/settingsService";
import {runInBackground} from "@/services/messaging/background";
import {emailRequestFulfilled} from "@/services/messaging/emails";
import {emailNewRequestToNgo, emailRequestCancelled, emailRequestCancelledNgo, emailTeamOfRequest, TTeamAlert} from "@/services/messaging/requestEmails";
import {waNewRequestToNgos, waRequestFulfilled} from "@/services/messaging/whatsappMessages";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {waitingText} from "@/utils/waitingText";
import {parseEmailList} from "@/validationSchema/settingsSchema";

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
			requestId: request.id,
		});
		runInBackground(() => emailRequestFulfilled(request.id));
		runInBackground(() => waRequestFulfilled(request.id));
	} catch (error) {
		console.error("notifyRequestFulfilled failed:", error);
	}
}

// Alerts these NGOs (website, email, WhatsApp) and keeps it in the request's history
export async function alertNgosOfRequest(requestId: string, ngoIds: string[], {reminder = false, actor}: {reminder?: boolean; actor?: TRequestActor} = {}) {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {bloodGroup: true, units: true, hospital: true, urgency: true, organisationId: true}});
		if (!request || !ngoIds.length) return;

		await recordRequestEvents(ngoIds.map((organisationId) => ({requestId, organisationId, type: reminder ? ("NGO_REMINDED" as const) : ("NGO_ALERTED" as const), actor})));
		await Promise.all(
			ngoIds.map((ngoId) =>
				notifyOrganisation(ngoId, {
					type: "NEW_REQUEST_NEARBY",
					title: `${reminder ? "Reminder: " : ""}${request.urgency === "high" ? "Urgent: " : ""}${request.bloodGroup ?? ""} blood ${request.organisationId ? "request sent to you" : "needed near you"}`,
					message: `${request.units ?? "-"} unit(s) at ${request.hospital ?? "a hospital"}.${reminder ? " No donor is confirmed yet." : ""}`,
					link: "/ngo/requests",
					requestId,
				}),
			),
		);
		runInBackground(() => waNewRequestToNgos(requestId, ngoIds));
		runInBackground(async () => {
			for (const ngoId of ngoIds) await emailNewRequestToNgo(requestId, ngoId, {reminder});
		});
	} catch (error) {
		console.error("alertNgosOfRequest failed:", error);
	}
}

// New or reopened request: alert the NGO whose link was used, or else every NGO covering the hospital (same rule as their Requests page), and our team.
export async function sendOutRequest(requestId: string, kind: "new" | "reopened") {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {organisationId: true, sharedNgoIds: true, latitude: true, longitude: true}});
		if (!request) return;

		const ngoIds = await getRequestNgoIds(request);
		if (ngoIds.length) await alertNgosOfRequest(requestId, ngoIds);
		else await recordRequestEvent({requestId, type: "NO_NGO_NEARBY"});
		await alertTeamOfRequest(requestId, kind, ngoIds.length ? `${ngoIds.length} NGO${ngoIds.length === 1 ? " was" : "s were"} alerted.` : "No NGO covers this area, so nobody was alerted. Please help this family.");
	} catch (error) {
		console.error("sendOutRequest failed:", error);
	}
}

const TEAM_TITLES: Record<TTeamAlert, string> = {new: "New request", reopened: "Request sent again", cancelled: "Request closed", expired: "Request expired"};

// Tell our own team, on the website and by email (addresses in Settings, or every staff member who handles requests)
export async function alertTeamOfRequest(requestId: string, kind: TTeamAlert, summary: string) {
	try {
		const [request, settings, admins] = await Promise.all([
			prisma.request.findUnique({where: {id: requestId}, select: {bloodGroup: true, units: true, hospital: true, locationName: true, urgency: true, notes: true}}),
			getPlatformSettings(),
			prisma.user.findMany({where: {role: "admin", status: "active"}, select: {id: true, email: true, role: true, staffRole: true}}),
		]);
		if (!request || request.notes === DEMO_REQUEST_MARKER) return;

		const team = admins.filter((admin) => hasAdminPermission(admin, "requests"));
		const urgent = request.urgency === "high" && (kind === "new" || kind === "reopened") ? "Urgent: " : "";
		await notifyUsers(
			team.map((admin) => admin.id),
			{
				type: `TEAM_REQUEST_${kind.toUpperCase()}`,
				title: `${urgent}${TEAM_TITLES[kind]}: ${request.bloodGroup ?? "blood"}, ${request.units ?? "-"} unit(s)`,
				message: `${requestId} at ${request.hospital ?? "a hospital"}, ${(request.locationName ?? "").split(",").slice(0, 3).join(",")}. ${summary}`,
				link: `/admin/blood-request-monitoring/${requestId}`,
				requestId,
			},
		);
		const chosen = parseEmailList(settings.requestAlertEmails);
		runInBackground(() => emailTeamOfRequest(requestId, kind, summary, chosen.length ? chosen : team.map((admin) => admin.email)));
	} catch (error) {
		console.error("alertTeamOfRequest failed:", error);
	}
}

// Closed without a donation: every NGO that was alerted stops looking, the requester learns how to reopen it, and our team knows
export async function notifyRequestCancelled(requestId: string, reason: string, byTeam: boolean) {
	try {
		const [request, alerted, involved, confirmed] = await Promise.all([
			prisma.request.findUnique({where: {id: requestId}, select: {userId: true, createdAt: true}}),
			getAlertedNgoIds(requestId),
			getInvolvedNgoIds(requestId),
			prisma.requestDonors.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}}),
		]);
		if (!request) return;

		const why = closeReasonLabel(reason);
		const withDonors = new Set(confirmed.map((row) => row.organisationId));
		const ngoIds = [...new Set([...alerted, ...involved])];
		for (const organisationId of ngoIds) {
			await notifyOrganisation(organisationId, {type: "REQUEST_CANCELLED", title: `Request ${requestId} is closed`, message: `${why}. ${withDonors.has(organisationId) ? "Your donors have been told not to come." : "You can stop looking for a donor."}`, link: "/ngo/requests", requestId});
		}
		if (byTeam) await notifyUsers([request.userId], {type: "REQUEST_CANCELLED", title: `Your request ${requestId} is closed`, message: `${why}. If you still need blood, open it and choose a new date.`, link: `/user/request/${requestId}`, requestId});
		else await alertTeamOfRequest(requestId, "cancelled", `The family closed it ${waitingText(dayjs().diff(request.createdAt, "minute"))} after asking. Reason: ${why.toLowerCase()}.`);

		runInBackground(async () => {
			await emailRequestCancelled(requestId, reason, byTeam);
			for (const organisationId of ngoIds) await emailRequestCancelledNgo(requestId, organisationId, reason);
		});
	} catch (error) {
		console.error("notifyRequestCancelled failed:", error);
	}
}
