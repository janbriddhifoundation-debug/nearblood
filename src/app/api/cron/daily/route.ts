import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {prisma} from "../../../../../prisma/prisma";
import {notifyUsers} from "@/services/notificationService";
import {waCampReminder, waProofReminder} from "@/services/messaging/whatsappMessages";
import {safeEqual} from "@/utils/encryption";
import {emailDonorRegistrationReminder, emailNgoRegistrationReminder} from "@/services/messaging/emails";

// Proof reminders stop after this many per request
const MAX_PROOF_REMINDERS = 3;
// Unfinished NGO and donor sign-ups get a reminder this many days after signing up (one each, then they stop)
const NGO_REMINDER_DAYS = [1, 7];
const DONOR_REMINDER_DAYS = [1, 7];

// Daily reminders. Called once a day by the server's cron (see doc/DEPLOY.md) with "Authorization: Bearer <CRON_SECRET>".
// Safe to call more than once a day: every reminder is de-duplicated through the Notification table.
export async function GET(req: NextRequest) {
	const secret = process.env.CRON_SECRET;
	if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
		return NextResponse.json({error: "Unauthorized"}, {status: 401});
	}

	const result = {proofReminders: 0, campReminders: 0, ngoRegistrationReminders: 0, donorRegistrationReminders: 0};

	try {
		// 1. Donors were assigned and the donation date has passed, but no proof yet
		const waitingForProof = await prisma.$queryRaw<{id: string; userId: string}[]>`
			SELECT r.id, r."userId"
			FROM "Request" r
			JOIN LATERAL (SELECT activity FROM "RequestActivity" WHERE "requestId" = r.id ORDER BY "createdAt" DESC LIMIT 1) ra ON true
			WHERE ra.activity = 'DONORS_ASSIGNED' AND r."requirementDate" < ${dayjs().subtract(12, "hour").toDate()}
		`;

		for (const request of waitingForProof) {
			const link = `/user/upload-proof?request=${request.id}`;
			const [recent, total] = await Promise.all([
				prisma.notification.count({where: {userId: request.userId, type: "PROOF_REMINDER", link, createdAt: {gte: dayjs().subtract(44, "hour").toDate()}}}),
				prisma.notification.count({where: {userId: request.userId, type: "PROOF_REMINDER", link}}),
			]);
			if (recent > 0 || total >= MAX_PROOF_REMINDERS) continue;

			await notifyUsers([request.userId], {type: "PROOF_REMINDER", title: `Please upload donation proof for ${request.id}`, message: "Once you upload proof, your request is closed and the donors get their certificates.", link});
			await waProofReminder(request.id);
			result.proofReminders++;
		}

		// 2. Camps happening tomorrow: remind registered donors
		const tomorrow = dayjs().add(1, "day");
		const registrations = await prisma.eventRegistration.findMany({
			where: {status: "REGISTERED", Event: {status: {not: "CLOSED"}, eventDate: {gte: tomorrow.startOf("day").toDate(), lte: tomorrow.endOf("day").toDate()}}, Donor: {userId: {not: null}}},
			select: {id: true, eventId: true, Donor: {select: {userId: true}}, Event: {select: {eventName: true, venueName: true}}},
		});

		for (const registration of registrations) {
			const userId = registration.Donor.userId!;
			const link = `/donor/camps?camp=${registration.eventId}`;
			const alreadySent = await prisma.notification.count({where: {userId, type: "CAMP_REMINDER", link}});
			if (alreadySent) continue;

			await notifyUsers([userId], {type: "CAMP_REMINDER", title: `Tomorrow: ${registration.Event.eventName}`, message: `You registered to donate${registration.Event.venueName ? ` at ${registration.Event.venueName}` : ""}. Eat well and carry an ID.`, link});
			await waCampReminder(registration.id);
			result.campReminders++;
		}

		// 3. Picked "Register Your NGO" at sign-up but never submitted the NGO form
		const unfinishedNgos = await prisma.user.findMany({
			where: {role: "ngo", OR: [{status: null}, {status: {not: "suspended"}}], Organisation: {none: {}}, createdAt: {lte: dayjs().subtract(NGO_REMINDER_DAYS[0], "day").toDate(), gte: dayjs().subtract(30, "day").toDate()}},
			select: {id: true, createdAt: true},
		});

		for (const user of unfinishedNgos) {
			const sent = await prisma.messageLog.count({where: {template: "ngo_registration_reminder", relatedType: "User", relatedId: user.id}});
			const dueDay = NGO_REMINDER_DAYS[sent];
			if (dueDay === undefined || dayjs().diff(user.createdAt, "day") < dueDay) continue;

			await emailNgoRegistrationReminder(user.id);
			result.ngoRegistrationReminders++;
		}

		// 4. Picked "Become a donor" at sign-up but never submitted the donor form
		const unfinishedDonors = await prisma.user.findMany({
			where: {role: "donor", OR: [{status: null}, {status: {not: "suspended"}}], Donor: {is: null}, createdAt: {lte: dayjs().subtract(DONOR_REMINDER_DAYS[0], "day").toDate(), gte: dayjs().subtract(30, "day").toDate()}},
			select: {id: true, createdAt: true},
		});

		for (const user of unfinishedDonors) {
			const [sent, recent] = await Promise.all([
				prisma.messageLog.count({where: {template: "donor_registration_reminder", relatedType: "User", relatedId: user.id}}),
				// At least 6 days between reminders, also for people who signed up before reminders existed
				prisma.messageLog.count({where: {template: "donor_registration_reminder", relatedType: "User", relatedId: user.id, createdAt: {gte: dayjs().subtract(6, "day").toDate()}}}),
			]);
			const dueDay = DONOR_REMINDER_DAYS[sent];
			if (dueDay === undefined || recent > 0 || dayjs().diff(user.createdAt, "day") < dueDay) continue;

			await emailDonorRegistrationReminder(user.id);
			result.donorRegistrationReminders++;
		}

		return NextResponse.json({success: true, ...result}, {status: 200});
	} catch (error) {
		console.error("Daily cron failed:", error);
		return NextResponse.json({success: false, ...result}, {status: 500});
	}
}
