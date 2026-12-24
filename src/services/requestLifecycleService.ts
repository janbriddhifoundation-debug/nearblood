import dayjs from "dayjs";
import {prisma} from "../../prisma/prisma";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";
import {notifyAdmins, notifyDonors, notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {emailBankDetailsReminder, emailDonationReminder, emailDonorNotNeeded, emailNgoProofReminder, emailProofReminder, emailRequestExpired, emailStillNeeded} from "@/services/messaging/requestEmails";
import {waProofReminder} from "@/services/messaging/whatsappMessages";
import {getLatestActivity} from "@/services/ngoRequestService";

// Hours the requester has to answer "Do you still need blood?" before the request closes
const EXPIRY_ANSWER_HOURS = 24;
const MAX_PROOF_REMINDERS = 3;
// No proof this long after the needed date: our team looks at it
const UNCONFIRMED_AFTER_DAYS = 7;
const BANK_REMINDER_DAYS = [3, 14];

const requesterLink = (requestId: string) => `/user/request/${requestId}`;

// Every NGO working on a request: the one it was sent to, those with donors on it and those who asked donors
export async function getInvolvedNgoIds(requestId: string) {
	const [request, assigned, asked] = await Promise.all([
		prisma.request.findUnique({where: {id: requestId}, select: {organisationId: true}}),
		prisma.requestDonors.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}}),
		prisma.donorAsk.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}}),
	]);
	return [...new Set([request?.organisationId, ...assigned.map((row) => row.organisationId), ...asked.map((row) => row.organisationId)].filter((id): id is string => !!id))];
}

// Tell confirmed donors not to travel
export async function standDownDonors(requestId: string, donorIds: string[]) {
	await notifyDonors(donorIds, {type: "DONATION_NOT_NEEDED", title: "You don't need to come this time", message: "You're no longer needed for this donation. Thank you for being ready to help.", link: "/donor/donations"});
	for (const donorId of donorIds) await emailDonorNotNeeded(requestId, donorId);
}

// Hourly: the needed time passed with no confirmed donor. Ask the requester once; with no answer in 24 hours, close as expired.
export async function processExpiredRequests() {
	const result = {stillNeededAsked: 0, expired: 0};
	const overdue = await prisma.$queryRaw<{id: string; userId: string; requirementDate: Date}[]>`
		SELECT r.id, r."userId", r."requirementDate"
		FROM "Request" r
		JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) ra ON true
		WHERE ra.activity = 'REQUEST_SENT' AND r."requirementDate" < ${new Date()} AND r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}
	`;

	for (const request of overdue) {
		// Asked since the current needed date: a new date starts over
		const asked = await prisma.notification.findFirst({where: {userId: request.userId, type: "REQUEST_STILL_NEEDED", link: requesterLink(request.id), createdAt: {gte: request.requirementDate}}, orderBy: {createdAt: "asc"}, select: {createdAt: true}});

		if (!asked) {
			await notifyUsers([request.userId], {type: "REQUEST_STILL_NEEDED", title: "Do you still need blood?", message: `The time you needed blood by has passed. Choose a new date, or tell us you found blood. ${request.id} closes in ${EXPIRY_ANSWER_HOURS} hours otherwise.`, link: requesterLink(request.id)});
			await emailStillNeeded(request.id);
			result.stillNeededAsked++;
			continue;
		}
		if (dayjs().diff(asked.createdAt, "hour", true) < EXPIRY_ANSWER_HOURS) continue;
		// A donor may have been confirmed while this ran
		if ((await getLatestActivity(request.id)) !== "REQUEST_SENT") continue;

		await prisma.requestActivity.create({data: {requestId: request.id, activity: "REQUEST_EXPIRED"}});
		await notifyUsers([request.userId], {type: "REQUEST_EXPIRED", title: `Request ${request.id} closed: no donor found`, message: "We're sorry we couldn't find a donor in time. If you still need blood, open it and choose a new date.", link: requesterLink(request.id)});
		for (const organisationId of await getInvolvedNgoIds(request.id)) {
			await notifyOrganisation(organisationId, {type: "REQUEST_EXPIRED", title: `Request ${request.id} expired`, message: "The needed time passed and no donor was confirmed.", link: "/ngo/requests"});
		}
		await emailRequestExpired(request.id);
		result.expired++;
	}
	return result;
}

// Hourly: confirmed donors get one reminder in the last 24 hours before the donation
export async function remindConfirmedDonors() {
	let sent = 0;
	const upcoming = await prisma.$queryRaw<{requestId: string; donorId: string}[]>`
		SELECT rd."requestId", rd."donorId"
		FROM "RequestDonors" rd
		JOIN "Request" r ON r.id = rd."requestId"
		JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) ra ON true
		WHERE ra.activity = 'DONORS_ASSIGNED' AND rd."donorId" IS NOT NULL
			AND r."requirementDate" BETWEEN ${new Date()} AND ${dayjs().add(24, "hour").toDate()}
			AND rd."createdAt" < ${dayjs().subtract(6, "hour").toDate()}
	`;
	for (const {requestId, donorId} of upcoming) {
		const done = await prisma.messageLog.count({where: {template: "donation_reminder", relatedId: `${requestId}:${donorId}`}});
		if (done) continue;
		await emailDonationReminder(requestId, donorId);
		sent++;
	}
	return sent;
}

// Daily: a donor was confirmed and the date has passed, but there is no proof. Reminds the requester and the NGO, then tells our team.
export async function remindMissingProof() {
	let reminders = 0;
	const waiting = await prisma.$queryRaw<{id: string; userId: string; requirementDate: Date}[]>`
		SELECT r.id, r."userId", r."requirementDate"
		FROM "Request" r
		JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) ra ON true
		WHERE ra.activity = 'DONORS_ASSIGNED' AND r."requirementDate" < ${dayjs().subtract(12, "hour").toDate()}
	`;

	for (const request of waiting) {
		const link = `/user/upload-proof?request=${request.id}`;
		const [recent, total] = await Promise.all([
			prisma.notification.count({where: {userId: request.userId, type: "PROOF_REMINDER", link, createdAt: {gte: dayjs().subtract(44, "hour").toDate()}}}),
			prisma.notification.count({where: {userId: request.userId, type: "PROOF_REMINDER", link}}),
		]);

		if (!recent && total < MAX_PROOF_REMINDERS) {
			await notifyUsers([request.userId], {type: "PROOF_REMINDER", title: `Please upload donation proof for ${request.id}`, message: "Once you upload proof, your request is closed and the donors get their certificates.", link});
			await waProofReminder(request.id);
			await emailProofReminder(request.id);
			const ngos = await prisma.requestDonors.findMany({where: {requestId: request.id}, distinct: ["organisationId"], select: {organisationId: true}});
			for (const {organisationId} of ngos) {
				if (!organisationId) continue;
				await notifyOrganisation(organisationId, {type: "PROOF_REMINDER", title: `Did the donation happen for ${request.id}?`, message: "Upload the proof, or remove the donor if they couldn't come.", link: "/ngo/donation-verification"});
				await emailNgoProofReminder(request.id, organisationId);
			}
			reminders++;
		}

		if (dayjs().diff(request.requirementDate, "day") >= UNCONFIRMED_AFTER_DAYS) {
			const adminLink = `/admin/blood-request-monitoring/${request.id}`;
			const told = await prisma.notification.count({where: {type: "REQUEST_UNCONFIRMED", link: adminLink}});
			if (!told) await notifyAdmins({type: "REQUEST_UNCONFIRMED", title: `No proof for ${request.id}`, message: `A donor was confirmed, but there is no proof ${UNCONFIRMED_AFTER_DAYS} days after the needed date. Please check with the NGO.`, link: adminLink});
		}
	}
	return reminders;
}

// Daily: approved NGOs with no bank details can't receive thank-you donations. Two reminders, then stop.
export async function remindBankDetails() {
	let sent = 0;
	const ngos = await prisma.organisation.findMany({where: {approvedAt: {not: null, lte: dayjs().subtract(BANK_REMINDER_DAYS[0], "day").toDate()}, BankAccount: {is: null}}, select: {id: true, approvedAt: true}});
	for (const ngo of ngos) {
		const logs = await prisma.messageLog.findMany({where: {template: "bank_details_reminder", relatedId: ngo.id}, orderBy: {createdAt: "desc"}, select: {createdAt: true}});
		const dueDay = BANK_REMINDER_DAYS[logs.length];
		if (dueDay === undefined || dayjs().diff(ngo.approvedAt, "day") < dueDay) continue;
		// Older NGOs: keep the same distance between the two
		if (logs[0] && dayjs().diff(logs[0].createdAt, "day") < BANK_REMINDER_DAYS[1] - BANK_REMINDER_DAYS[0]) continue;
		await emailBankDetailsReminder(ngo.id);
		sent++;
	}
	return sent;
}
