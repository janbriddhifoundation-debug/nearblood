import {prisma} from "../../prisma/prisma";
import {getLatestActivity} from "@/services/ngoRequestService";
import {standDownDonors} from "@/services/requestLifecycleService";
import {recordRequestEvent, TRequestActor} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {notifyRequestCancelled, sendOutRequest} from "@/services/messaging/requestMessages";

// Changes made by the requester, or by our team for them. Each returns an error message, or null when done.

// New date: also reopens a request that expired or was closed
export async function changeRequestDate(requestId: string, requirementDate: Date, actor: TRequestActor): Promise<string | null> {
	const status = await getLatestActivity(requestId);
	if (status === "DONORS_ASSIGNED") return "The date can't be changed now. Please call the NGO that confirmed the donor.";
	if (status !== "REQUEST_SENT" && status !== "REQUEST_EXPIRED" && status !== "REQUEST_CANCELLED") return "This request is already fulfilled";

	const reopening = status !== "REQUEST_SENT";
	await prisma.$transaction([
		prisma.request.update({where: {id: requestId}, data: {requirementDate, closeReason: null}}),
		// Answers were for the old date, so donors are asked again
		prisma.donorAsk.deleteMany({where: {requestId}}),
		// Donors confirmed before it was closed were told not to come
		...(reopening ? [prisma.requestDonors.deleteMany({where: {requestId, DonationCertificate: {is: null}}}), prisma.requestActivity.create({data: {requestId, activity: "REQUEST_SENT"}})] : []),
	]);
	await recordRequestEvent({requestId, type: reopening ? "REOPENED" : "DATE_CHANGED", actor, detail: {requirementDate: requirementDate.toISOString()}});
	runInBackground(() => sendOutRequest(requestId, "reopened"));
	return null;
}

export async function cancelRequest(requestId: string, reason: string, actor: TRequestActor, note?: string): Promise<string | null> {
	const status = await getLatestActivity(requestId);
	if (status !== "REQUEST_SENT" && status !== "DONORS_ASSIGNED") return "This request is already closed";

	await prisma.$transaction([prisma.requestActivity.create({data: {requestId, activity: "REQUEST_CANCELLED"}}), prisma.request.update({where: {id: requestId}, data: {closeReason: reason}})]);
	await recordRequestEvent({requestId, type: "CANCELLED", actor, detail: {reason, ...(note ? {note} : {})}});

	const donors = await prisma.requestDonors.findMany({where: {requestId, donorId: {not: null}}, select: {donorId: true}});
	runInBackground(() => notifyRequestCancelled(requestId, reason, actor.type === "ADMIN"));
	runInBackground(() => standDownDonors(requestId, donors.map((donor) => donor.donorId!)));
	return null;
}
