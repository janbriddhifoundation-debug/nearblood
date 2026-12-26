import {prisma} from "../../prisma/prisma";
import {isOpenRequest} from "@/data/RequestStatus";
import {REQUEST_MESSAGE_TOPICS, TMessageAudience, TRequestMessageCell, TRequestMessageRow} from "@/data/RequestMessages";
import {getIntegration} from "@/services/integrationService";
import {getLatestActivity} from "@/services/ngoRequestService";
import {emailDonorAccepted, emailDonorAsk, emailDonorConfirmed, emailDonorNotNeeded, emailDonorsConfirmed, emailNewRequestToNgo, emailProofUploadedNgo, emailRequestCancelled, emailRequestExpired, emailRequestReceived, emailStillNeeded} from "@/services/messaging/requestEmails";
import {emailRequestFulfilled} from "@/services/messaging/emails";
import {waDonorAsk, waNewRequestToNgos, waProofReminder, waRequestFulfilled} from "@/services/messaging/whatsappMessages";
import {getRequestNgoIds} from "@/services/requestCoverageService";

type TLog = {id: string; channel: "EMAIL" | "WHATSAPP"; template: string; status: string; requestId: string | null; recipientId: string | null; relatedId: string | null};
type TResend = {openOnly: boolean; run: (log: TLog & {requestId: string}) => Promise<unknown>};

// Messages that can be sent again as they were. openOnly: pointless or wrong once the request is closed.
const RESEND: Record<string, TResend> = {
	request_received: {
		openOnly: true,
		run: async ({requestId}) => {
			const request = await prisma.request.findUnique({where: {id: requestId}, select: {organisationId: true, sharedNgoIds: true, latitude: true, longitude: true}});
			if (request) await emailRequestReceived(requestId, (await getRequestNgoIds(request)).length);
		},
	},
	new_request_ngo: {openOnly: true, run: ({requestId, recipientId}) => (recipientId ? emailNewRequestToNgo(requestId, recipientId) : Promise.resolve())},
	donor_ask: {openOnly: true, run: ({relatedId}) => (relatedId ? emailDonorAsk(relatedId) : Promise.resolve())},
	donor_accepted: {openOnly: true, run: ({relatedId}) => (relatedId ? emailDonorAccepted(relatedId) : Promise.resolve())},
	request_still_needed: {openOnly: true, run: ({requestId}) => emailStillNeeded(requestId)},
	donor_confirmed: {openOnly: true, run: ({requestId, recipientId}) => (recipientId ? emailDonorConfirmed(requestId, recipientId) : Promise.resolve())},
	donors_confirmed: {
		openOnly: true,
		run: async ({requestId}) => {
			const donors = await prisma.requestDonors.findMany({where: {requestId, organisationId: {not: null}}, select: {organisationId: true}});
			if (donors.length) await emailDonorsConfirmed(requestId, donors[0].organisationId!, donors.filter((donor) => donor.organisationId === donors[0].organisationId).length);
		},
	},
	donor_not_needed: {openOnly: false, run: ({requestId, recipientId}) => (recipientId ? emailDonorNotNeeded(requestId, recipientId) : Promise.resolve())},
	request_cancelled: {
		openOnly: false,
		run: async ({requestId}) => {
			const request = await prisma.request.findUnique({where: {id: requestId}, select: {closeReason: true}});
			const closed = await prisma.requestEvent.findFirst({where: {requestId, type: "CANCELLED"}, orderBy: {createdAt: "desc"}, select: {actorType: true}});
			if (request?.closeReason) await emailRequestCancelled(requestId, request.closeReason, closed?.actorType === "ADMIN");
		},
	},
	request_expired: {openOnly: false, run: ({requestId}) => emailRequestExpired(requestId)},
	request_fulfilled: {openOnly: false, run: ({requestId}) => emailRequestFulfilled(requestId)},
	proof_uploaded_ngo: {openOnly: false, run: ({requestId, recipientId}) => (recipientId ? emailProofUploadedNgo(requestId, recipientId) : Promise.resolve())},
	"wa:newRequestNgo": {openOnly: true, run: ({requestId, recipientId}) => (recipientId ? waNewRequestToNgos(requestId, [recipientId]) : Promise.resolve())},
	"wa:donorAsk": {openOnly: true, run: ({relatedId}) => (relatedId ? waDonorAsk(relatedId) : Promise.resolve())},
	"wa:proofReminder": {openOnly: true, run: ({requestId}) => waProofReminder(requestId)},
	"wa:requestFulfilled": {openOnly: false, run: ({requestId}) => waRequestFulfilled(requestId)},
};

// WhatsApp logs keep the name of the approved template, which is chosen in Settings
async function getWhatsappEventNames() {
	const {config} = await getIntegration("whatsapp");
	return Object.fromEntries(Object.entries(config.templates).map(([event, template]) => [template, event]));
}

const resendKey = (log: {channel: string; template: string}, events: Record<string, string>) => (log.channel === "EMAIL" ? log.template : `wa:${events[log.template] ?? log.template}`);
const canResend = (key: string, status: string, open: boolean) => (status === "FAILED" || status === "SKIPPED") && key in RESEND && (open || !RESEND[key].openOnly);

// Sends a failed or skipped message again
export async function resendRequestMessage(requestId: string, messageId: string): Promise<{error: string; sent?: undefined} | {error: null; sent: string}> {
	const [log, events, status] = await Promise.all([prisma.messageLog.findFirst({where: {id: messageId, requestId}}), getWhatsappEventNames(), getLatestActivity(requestId)]);
	if (!log) return {error: "Message not found"};
	const key = resendKey(log, events);
	if (!canResend(key, log.status, isOpenRequest(status))) return {error: "This message can't be sent again"};

	await RESEND[key].run({...log, requestId});
	const latest = await prisma.messageLog.findFirst({where: {requestId, channel: log.channel, template: log.template, recipientId: log.recipientId}, orderBy: {createdAt: "desc"}});
	if (!latest || latest.id === log.id) return {error: "The message wasn't sent: the person or the request has changed since"};
	if (latest.status === "FAILED" || latest.status === "SKIPPED") return {error: `Still not sent: ${latest.error ?? "unknown reason"}`};
	const topic = REQUEST_MESSAGE_TOPICS.find((item) => (log.channel === "EMAIL" ? item.email === log.template : `wa:${item.whatsapp}` === key));
	return {error: null, sent: `${log.channel === "EMAIL" ? "Email" : "WhatsApp"} "${topic?.label ?? log.template}" to ${latest.to}`};
}

type TPeople = {requester: {id: string; name: string | null}; ngos: Map<string, {name: string | null; userId: string}>; donors: Map<string, {name: string | null; userId: string | null}>};

// One row per person and piece of news, with the website alert, email and WhatsApp side by side
export async function getRequestMessageRows(requestId: string, {requester, ngos, donors}: TPeople): Promise<TRequestMessageRow[]> {
	const [notifications, logs, events, status] = await Promise.all([
		prisma.notification.findMany({where: {requestId}, orderBy: {createdAt: "asc"}, select: {userId: true, type: true, readAt: true, createdAt: true}}),
		prisma.messageLog.findMany({where: {requestId}, orderBy: {createdAt: "asc"}}),
		getWhatsappEventNames(),
		getLatestActivity(requestId),
	]);
	const open = isOpenRequest(status);
	const ngoByUser = new Map([...ngos].map(([id, ngo]) => [ngo.userId, id]));
	const donorByUser = new Map([...donors].filter(([, donor]) => donor.userId).map(([id, donor]) => [donor.userId!, id]));

	const nameOf = (audience: TMessageAudience, id: string) => {
		if (audience === "team") return "NearBlood team";
		if (audience === "requester") return requester.name ?? "Requester";
		return (audience === "ngo" ? ngos.get(id)?.name : donors.get(id)?.name) ?? (audience === "ngo" ? "An NGO" : "A donor");
	};

	const rows = new Map<string, TRequestMessageRow>();
	const put = (audience: TMessageAudience, recipientId: string, topic: {key: string; label: string}, channel: "website" | "email" | "whatsapp", cell: Omit<TRequestMessageCell, "count">) => {
		const key = `${topic.key}:${recipientId}`;
		const row = rows.get(key) ?? {key, audience, recipient: nameOf(audience, recipientId), topic: topic.label, website: null, email: null, whatsapp: null, at: cell.at};
		// The team is one row: a copy that didn't go out must not hide behind one that did
		const previous = row[channel];
		const keepProblem = audience === "team" && previous && ["FAILED", "SKIPPED", "UNREAD"].includes(cell.status) === false && ["FAILED", "SKIPPED"].includes(previous.status);
		row[channel] = {...(keepProblem ? previous : cell), count: (previous?.count ?? 0) + 1};
		rows.set(key, row);
	};

	for (const item of notifications) {
		const candidates = REQUEST_MESSAGE_TOPICS.filter((topic) => topic.notification?.includes(item.type));
		// One login can be requester, NGO and donor: the type decides, then who they are on this request
		for (const topic of candidates) {
			const recipientId = topic.audience === "team" ? "team" : topic.audience === "requester" ? (item.userId === requester.id ? requester.id : null) : topic.audience === "ngo" ? ngoByUser.get(item.userId) : donorByUser.get(item.userId);
			if (!recipientId) continue;
			put(topic.audience, recipientId, topic, "website", {status: item.readAt ? "READ" : "UNREAD", at: item.createdAt.toISOString()});
			break;
		}
	}

	for (const log of logs) {
		const event = log.channel === "WHATSAPP" ? (events[log.template] ?? log.template) : null;
		const matches = REQUEST_MESSAGE_TOPICS.filter((topic) => (log.channel === "EMAIL" ? topic.email === log.template : topic.whatsapp === event));
		const isNgo = !!log.recipientId && ngos.has(log.recipientId);
		const topic = matches.length > 1 ? (matches.find((item) => item.audience === (isNgo ? "ngo" : "requester")) ?? matches[0]) : matches[0];
		if (!topic) continue;
		put(topic.audience, topic.audience === "requester" ? requester.id : (log.recipientId ?? "unknown"), topic, log.channel === "EMAIL" ? "email" : "whatsapp", {
			status: log.status,
			at: log.createdAt.toISOString(),
			error: log.error,
			messageId: log.id,
			canResend: canResend(resendKey(log, events), log.status, open),
		});
	}

	// Donors without a login can't get website alerts: say why instead of leaving a gap
	for (const row of rows.values()) {
		if (row.audience !== "donor" || row.website) continue;
		if (!donors.get(row.key.split(":")[1])?.userId) row.website = {status: "SKIPPED", at: row.at, count: 1, error: "No NearBlood login"};
	}
	return [...rows.values()].sort((a, b) => a.at.localeCompare(b.at));
}
