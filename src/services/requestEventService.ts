import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import type {TRequestActorType, TRequestEventType} from "@/data/RequestEvents";

export type TRequestActor = {type: TRequestActorType; id?: string | null};

export type TRequestEventInput = {
	requestId: string;
	type: TRequestEventType;
	actor?: TRequestActor;
	organisationId?: string | null;
	donorId?: string | null;
	detail?: Prisma.InputJsonObject;
};

// Adds steps to a request's history. Like notifications, a failure never breaks the action itself.
export async function recordRequestEvents(events: TRequestEventInput[]) {
	if (!events.length) return;
	try {
		await prisma.requestEvent.createMany({
			data: events.map(({actor, ...event}) => ({...event, actorType: actor?.type ?? "SYSTEM", actorId: actor?.id ?? null})),
		});
	} catch (error) {
		console.error("Failed to record request history:", error);
	}
}

export const recordRequestEvent = (event: TRequestEventInput) => recordRequestEvents([event]);

// An NGO loaded a page showing these requests. Kept once per alert: again only after a new alert or reminder.
export async function recordNgoViews(requestIds: string[], organisationId: string, actorId: string, type: "NGO_VIEWED" | "DONORS_VIEWED" = "NGO_VIEWED") {
	if (!requestIds.length) return;
	try {
		const latest = await prisma.requestEvent.findMany({
			where: {requestId: {in: requestIds}, organisationId, type: {in: ["NGO_ALERTED", "NGO_REMINDED", type]}},
			orderBy: {createdAt: "desc"},
			distinct: ["requestId"],
			select: {requestId: true, type: true},
		});
		const seen = new Set(latest.filter((event) => event.type === type).map((event) => event.requestId));
		await recordRequestEvents(requestIds.filter((id) => !seen.has(id)).map((requestId) => ({requestId, type, organisationId, actor: {type: "NGO", id: actorId}})));
	} catch (error) {
		console.error("Failed to record NGO views:", error);
	}
}

// NGOs that were alerted about a request at any time
export async function getAlertedNgoIds(requestId: string) {
	const rows = await prisma.requestEvent.findMany({where: {requestId, type: "NGO_ALERTED", organisationId: {not: null}}, distinct: ["organisationId"], select: {organisationId: true}});
	return rows.map((row) => row.organisationId!);
}

// Every NGO working on a request: the one it was sent to, those with donors on it and those who asked donors
export async function getInvolvedNgoIds(requestId: string) {
	const [request, assigned, asked] = await Promise.all([
		prisma.request.findUnique({where: {id: requestId}, select: {organisationId: true}}),
		prisma.requestDonors.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}}),
		prisma.donorAsk.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}}),
	]);
	return [...new Set([request?.organisationId, ...assigned.map((row) => row.organisationId), ...asked.map((row) => row.organisationId)].filter((id): id is string => !!id))];
}
