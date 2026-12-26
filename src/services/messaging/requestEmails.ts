import dayjs from "dayjs";
import {prisma} from "../../../prisma/prisma";
import {sendEmail} from "@/services/messaging/emailService";
import {appUrl, emailButton, emailDetails, emailParagraph, escapeHtml} from "@/services/messaging/emailLayout";
import {closeReasonLabel} from "@/data/RequestEvents";

// Emails for each step of a blood request. No phone numbers in any of them: people are contacted by the NGO.
// They never throw (sendEmail logs failures to MessageLog).

const E_RAKTKOSH = "https://eraktkosh.mohfw.gov.in/";

const requestSelect = {
	id: true,
	userId: true,
	bloodGroup: true,
	units: true,
	hospital: true,
	locationName: true,
	requirementDate: true,
	urgency: true,
	user: {select: {name: true, email: true}},
	Organisation: {select: {name: true}},
} as const;

const getRequest = (requestId: string) => prisma.request.findUnique({where: {id: requestId}, select: requestSelect});
type TRequest = NonNullable<Awaited<ReturnType<typeof getRequest>>>;

const getNgo = (organisationId: string) => prisma.organisation.findUnique({where: {id: organisationId}, select: {name: true, user: {select: {email: true, name: true}}}});
const getDonor = (donorId: string) => prisma.donor.findUnique({where: {id: donorId}, select: {id: true, name: true, email: true, User: {select: {email: true}}, Organisation: {select: {name: true}}}});

// The server runs on India time (docker-compose TZ)
const when = (date: Date | null) => (date ? dayjs(date).format("ddd D MMM YYYY, h:mm A") : "As soon as possible");
const area = (locationName: string | null) => (locationName ?? "").split(",").slice(0, 3).join(",").trim() || "-";
const group = (request: TRequest) => request.bloodGroup ?? "Blood";
const urgent = (request: TRequest) => (request.urgency === "high" ? "Urgent: " : "");
const hello = (name: string | null | undefined) => emailParagraph(`Hello ${escapeHtml(name || "there")},`);

const requestDetails = (request: TRequest) =>
	emailDetails([
		["Blood group", request.bloodGroup ?? "-"],
		["Units needed", String(request.units ?? "-")],
		["Hospital", request.hospital ?? "-"],
		["Area", area(request.locationName)],
		["Needed by", when(request.requirementDate)],
	]);

// ---- Requester ----

export async function emailRequestReceived(requestId: string, ngoCount: number) {
	const request = await getRequest(requestId);
	if (!request) return;
	const sentTo = request.Organisation?.name ? `<strong>${escapeHtml(request.Organisation.name)}</strong>` : `${ngoCount} verified NGO${ngoCount === 1 ? "" : "s"} near the hospital`;
	await sendEmail({
		to: request.user.email,
		template: "request_received",
		subject: ngoCount ? `We've sent your blood request ${request.id}` : `No NGO near your hospital yet (${request.id})`,
		heading: ngoCount ? "Your blood request is sent" : "No NGO is working in your requested area yet",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			ngoCount
				? emailParagraph(`Your request has gone to ${sentTo}. They will look for a donor and contact you.`)
				: emailParagraph("Your request is saved and our team has been told, but no NGO near this hospital can arrange a donor right now."),
			requestDetails(request),
			emailParagraph(`${ngoCount ? "If it's an emergency, please also ask" : "Please don't wait for us: ask"} the hospital's blood bank, or check blood stock on <a href="${E_RAKTKOSH}">eRaktKosh</a>, the government's blood bank website.`),
			emailButton("View your request", appUrl(`/user/request/${request.id}`)),
		].join(""),
	});
}

export async function emailDonorsConfirmed(requestId: string, organisationId: string, count: number) {
	const [request, ngo] = await Promise.all([getRequest(requestId), getNgo(organisationId)]);
	if (!request || !ngo) return;
	await sendEmail({
		to: request.user.email,
		template: "donors_confirmed",
		subject: `${count === 1 ? "A donor is" : `${count} donors are`} confirmed for your request ${request.id}`,
		heading: count === 1 ? "A donor is confirmed" : `${count} donors are confirmed`,
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			emailParagraph(`<strong>${escapeHtml(ngo.name)}</strong> has confirmed ${count === 1 ? "a donor" : `${count} donors`} for your request. Open it to see the donor's details.`),
			requestDetails(request),
			emailParagraph("After the donation, upload a photo of the blood bank slip so the donor gets a certificate."),
			emailButton("View your request", appUrl(`/user/request/${request.id}`)),
		].join(""),
	});
}

export async function emailProofReminder(requestId: string) {
	const request = await getRequest(requestId);
	if (!request) return;
	await sendEmail({
		to: request.user.email,
		template: "proof_reminder",
		subject: `Did the donation happen? (${request.id})`,
		heading: "Please upload the donation proof",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			emailParagraph(`We hope the patient at <strong>${escapeHtml(request.hospital ?? "the hospital")}</strong> is doing well. If the donation happened, please upload a photo of the blood bank slip. It closes your request and the donor gets a certificate.`),
			emailButton("Upload proof", appUrl(`/user/upload-proof?request=${request.id}`)),
		].join(""),
	});
}

// The needed time has passed and no donor is confirmed
export async function emailStillNeeded(requestId: string) {
	const request = await getRequest(requestId);
	if (!request) return;
	await sendEmail({
		to: request.user.email,
		template: "request_still_needed",
		subject: `Do you still need ${group(request)} blood? (${request.id})`,
		heading: "Do you still need blood?",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			emailParagraph("The time you needed blood by has passed and no donor has been confirmed yet. We're sorry."),
			requestDetails(request),
			emailParagraph("Open your request to choose a new date, or tell us you found blood elsewhere. <strong>If we don't hear from you within 24 hours, the request closes.</strong>"),
			emailButton("Update your request", appUrl(`/user/request/${request.id}`)),
		].join(""),
	});
}

export async function emailRequestExpired(requestId: string) {
	const request = await getRequest(requestId);
	if (!request) return;
	await sendEmail({
		to: request.user.email,
		template: "request_expired",
		subject: `Your blood request ${request.id} has closed`,
		heading: "We couldn't find a donor in time",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			emailParagraph(`We're sorry. No donor was found for your request at <strong>${escapeHtml(request.hospital ?? "the hospital")}</strong>, so it is now closed.`),
			emailParagraph("If you still need blood, open the request and choose a new date. We'll send it out again."),
			emailButton("Open your request", appUrl(`/user/request/${request.id}`)),
		].join(""),
	});
}

// Closed without a donation, by the requester or by our team for them
export async function emailRequestCancelled(requestId: string, reason: string, byTeam: boolean) {
	const request = await getRequest(requestId);
	if (!request) return;
	await sendEmail({
		to: request.user.email,
		template: "request_cancelled",
		subject: `Your blood request ${request.id} is closed`,
		heading: "Your request is closed",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: request.userId,
		bodyHtml: [
			hello(request.user.name),
			emailParagraph(`${byTeam ? "Our team closed your blood request" : "You closed your blood request"}. Reason: ${escapeHtml(closeReasonLabel(reason).toLowerCase())}. NGOs have stopped looking for a donor.`),
			requestDetails(request),
			emailParagraph("<strong>Closed by mistake, or still need blood?</strong> Open the request and choose when you need it. We'll send it out again."),
			emailButton("Reopen your request", appUrl(`/user/request/${request.id}`)),
		].join(""),
	});
}

// ---- NearBlood team ----

const TEAM_SUBJECTS = {new: "New blood request", reopened: "Request sent again", cancelled: "Request closed", expired: "Request expired"} as const;
export type TTeamAlert = keyof typeof TEAM_SUBJECTS;

export async function emailTeamOfRequest(requestId: string, kind: TTeamAlert, summary: string, recipients: string[]) {
	const request = await getRequest(requestId);
	if (!request) return;
	for (const to of recipients) {
		await sendEmail({
			to,
			template: `team_request_${kind}`,
			subject: `${kind === "new" || kind === "reopened" ? urgent(request) : ""}${TEAM_SUBJECTS[kind]}: ${group(request)}, ${request.hospital ?? "hospital not given"} (${request.id})`,
			heading: TEAM_SUBJECTS[kind],
			relatedType: "Request",
			relatedId: request.id,
			requestId: request.id,
			recipientId: "team",
			bodyHtml: [emailParagraph(escapeHtml(summary)), requestDetails(request), emailButton("Open the request", appUrl(`/admin/blood-request-monitoring/${request.id}`))].join(""),
		});
	}
}

// ---- NGO ----

export async function emailRequestCancelledNgo(requestId: string, organisationId: string, reason: string) {
	const [request, ngo] = await Promise.all([getRequest(requestId), getNgo(organisationId)]);
	if (!request || !ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "request_cancelled_ngo",
		subject: `No longer needed: ${group(request)} blood at ${request.hospital ?? "a hospital"} (${request.id})`,
		heading: "This request is closed",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: organisationId,
		bodyHtml: [hello(ngo.name), emailParagraph(`You can stop looking for a donor for this request. Reason: ${escapeHtml(closeReasonLabel(reason).toLowerCase())}.`), requestDetails(request), emailParagraph("Thank you for being ready to help.")].join(""),
	});
}

export async function emailNewRequestToNgo(requestId: string, organisationId: string, {reminder = false}: {reminder?: boolean} = {}) {
	const [request, ngo] = await Promise.all([getRequest(requestId), getNgo(organisationId)]);
	if (!request || !ngo) return;
	const direct = !!request.Organisation;
	await sendEmail({
		to: ngo.user.email,
		template: "new_request_ngo",
		subject: `${reminder ? "Reminder: " : ""}${urgent(request)}${group(request)} blood needed at ${request.hospital ?? "a hospital"}`,
		heading: reminder ? "This patient is still waiting" : direct ? "A blood request was sent to you" : "Blood is needed near you",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: organisationId,
		bodyHtml: [
			hello(ngo.name),
			emailParagraph(reminder ? "No donor is confirmed for this request yet. Can you help?" : direct ? "Someone used your NGO's request link. This request came only to you." : "A patient near an area you serve needs blood."),
			requestDetails(request),
			emailParagraph("Open the request and choose <strong>Find Donors</strong> to ask your matching donors by email."),
			emailButton("Find donors", appUrl("/ngo/requests")),
		].join(""),
	});
}

export async function emailDonorAccepted(askId: string) {
	const ask = await prisma.donorAsk.findUnique({where: {id: askId}, select: {requestId: true, organisationId: true, Donor: {select: {name: true, bloodGroup: true}}}});
	if (!ask) return;
	const [request, ngo] = await Promise.all([getRequest(ask.requestId), getNgo(ask.organisationId)]);
	if (!request || !ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "donor_accepted",
		subject: `${ask.Donor.name ?? "A donor"} can donate for ${request.id}`,
		heading: "A donor said yes",
		relatedType: "DonorAsk",
		relatedId: askId,
		requestId: request.id,
		recipientId: ask.organisationId,
		bodyHtml: [
			hello(ngo.name),
			emailParagraph(`<strong>${escapeHtml(ask.Donor.name ?? "A donor")}</strong> (${escapeHtml(ask.Donor.bloodGroup ?? "-")}) can donate for this request:`),
			requestDetails(request),
			emailParagraph("Please call the donor and <strong>confirm</strong> them, so the patient's family knows."),
			emailButton("Confirm the donor", appUrl("/ngo/requests")),
		].join(""),
	});
}

export async function emailProofUploadedNgo(requestId: string, organisationId: string) {
	const [request, ngo] = await Promise.all([getRequest(requestId), getNgo(organisationId)]);
	if (!request || !ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "proof_uploaded_ngo",
		subject: `Donation proof uploaded for ${request.id}`,
		heading: "The family uploaded the donation proof",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: organisationId,
		bodyHtml: [
			hello(ngo.name),
			emailParagraph(`The request at <strong>${escapeHtml(request.hospital ?? "the hospital")}</strong> is now closed. Please mark which donors gave blood and issue their certificates.`),
			emailButton("Issue certificates", appUrl("/ngo/certificate-management")),
		].join(""),
	});
}

export async function emailNgoProofReminder(requestId: string, organisationId: string) {
	const [request, ngo] = await Promise.all([getRequest(requestId), getNgo(organisationId)]);
	if (!request || !ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "proof_reminder_ngo",
		subject: `Did the donation happen? (${request.id})`,
		heading: "Please confirm the donation",
		relatedType: "Request",
		relatedId: request.id,
		requestId: request.id,
		recipientId: organisationId,
		bodyHtml: [
			hello(ngo.name),
			emailParagraph("You confirmed a donor for this request, but there is no donation proof yet:"),
			requestDetails(request),
			emailParagraph("If the donation happened, you can upload a photo of the blood bank slip yourself. If the donor couldn't come, remove them from the request."),
			emailButton("Upload proof", appUrl("/ngo/donation-verification")),
		].join(""),
	});
}

export async function emailBankDetailsReminder(organisationId: string) {
	const ngo = await getNgo(organisationId);
	if (!ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "bank_details_reminder",
		subject: "Add your bank details to receive donations",
		heading: "One step left to receive donations",
		relatedType: "Organisation",
		relatedId: organisationId,
		bodyHtml: [
			hello(ngo.name),
			emailParagraph("When you complete a blood request, the family can thank your NGO with a donation. We can only send it to you once your bank details are added and checked."),
			emailButton("Add bank details", appUrl("/ngo/donations?tab=bank")),
		].join(""),
	});
}

// ---- Donor ----

export async function emailDonorAsk(askId: string) {
	const ask = await prisma.donorAsk.findUnique({where: {id: askId}, select: {requestId: true, donorId: true, token: true}});
	if (!ask) return;
	const [request, donor] = await Promise.all([getRequest(ask.requestId), getDonor(ask.donorId)]);
	if (!request || !donor) return;
	const link = appUrl(`/respond/${ask.token}`);
	const ngoName = donor.Organisation?.name ?? "Your NGO";
	await sendEmail({
		to: donor.User?.email ?? donor.email,
		template: "donor_ask",
		subject: `${urgent(request)}Can you donate? ${group(request)} blood needed at ${request.hospital ?? "a hospital"}`,
		heading: "Can you donate blood?",
		preheader: `${ngoName} is looking for a donor. Needed by ${when(request.requirementDate)}.`,
		relatedType: "DonorAsk",
		relatedId: askId,
		requestId: request.id,
		recipientId: ask.donorId,
		bodyHtml: [
			hello(donor.name),
			emailParagraph(`<strong>${escapeHtml(ngoName)}</strong> is looking for a donor for a patient, and your blood group can help.`),
			requestDetails(request),
			emailButton("I can donate", `${link}?answer=yes`),
			emailParagraph(`Can't this time? <a href="${escapeHtml(`${link}?answer=no`)}">Tell the NGO</a>, so they can ask someone else.`),
			emailParagraph("You don't need to sign in. If you say yes, the NGO will call you before anything is confirmed."),
		].join(""),
	});
}

export async function emailDonorConfirmed(requestId: string, donorId: string) {
	const [request, donor] = await Promise.all([getRequest(requestId), getDonor(donorId)]);
	if (!request || !donor) return;
	await sendEmail({
		to: donor.User?.email ?? donor.email,
		template: "donor_confirmed",
		subject: `You're confirmed to donate at ${request.hospital ?? "the hospital"}`,
		heading: "You're confirmed to donate",
		relatedType: "Request",
		relatedId: `${requestId}:${donorId}`,
		requestId: request.id,
		recipientId: donorId,
		bodyHtml: [
			hello(donor.name),
			emailParagraph(`Thank you! <strong>${escapeHtml(donor.Organisation?.name ?? "Your NGO")}</strong> confirmed you as a donor for this request:`),
			requestDetails(request),
			emailParagraph("Please eat well, drink plenty of water and carry a photo ID. If you can't make it, tell your NGO as soon as possible."),
		].join(""),
	});
}

export async function emailDonationReminder(requestId: string, donorId: string) {
	const [request, donor] = await Promise.all([getRequest(requestId), getDonor(donorId)]);
	if (!request || !donor) return;
	await sendEmail({
		to: donor.User?.email ?? donor.email,
		template: "donation_reminder",
		subject: `Reminder: your blood donation, ${when(request.requirementDate)}`,
		heading: "Your donation is coming up",
		relatedType: "Request",
		relatedId: `${requestId}:${donorId}`,
		requestId: request.id,
		recipientId: donorId,
		bodyHtml: [
			hello(donor.name),
			emailParagraph("A reminder of the blood donation you're confirmed for:"),
			requestDetails(request),
			emailParagraph("Please eat well, drink plenty of water and carry a photo ID. If you can't make it, tell your NGO as soon as possible."),
		].join(""),
	});
}

// Closed by the requester, or the NGO took the donor off the request: they shouldn't travel
export async function emailDonorNotNeeded(requestId: string, donorId: string) {
	const [request, donor] = await Promise.all([getRequest(requestId), getDonor(donorId)]);
	if (!request || !donor) return;
	await sendEmail({
		to: donor.User?.email ?? donor.email,
		template: "donor_not_needed",
		subject: `No need to come: donation at ${request.hospital ?? "the hospital"}`,
		heading: "You don't need to come this time",
		relatedType: "Request",
		relatedId: `${requestId}:${donorId}`,
		requestId: request.id,
		recipientId: donorId,
		bodyHtml: [hello(donor.name), emailParagraph("You're no longer needed for this donation, so please don't travel for it:"), requestDetails(request), emailParagraph("Thank you for being ready to help. Your NGO will contact you when someone needs your blood group again.")].join(""),
	});
}

// ---- Both ----

export async function emailProofRejected(requestId: string, reason: string, organisationIds: string[]) {
	const request = await getRequest(requestId);
	if (!request) return;
	const send = (recipientId: string, to: string | null | undefined, name: string | null | undefined, link: string) =>
		sendEmail({
			to,
			template: "proof_rejected",
			subject: `Please upload a new donation proof (${request.id})`,
			heading: "The donation proof wasn't accepted",
			relatedType: "Request",
			relatedId: request.id,
			requestId: request.id,
			recipientId,
			bodyHtml: [hello(name), emailParagraph(`We couldn't accept the donation proof for request <strong>${escapeHtml(request.id)}</strong>. Reason: ${escapeHtml(reason)}`), emailParagraph("Please upload a clear photo of the blood bank slip."), emailButton("Upload a new proof", appUrl(link))].join(""),
		});
	await send(request.userId, request.user.email, request.user.name, `/user/upload-proof?request=${request.id}`);
	for (const organisationId of organisationIds) {
		const ngo = await getNgo(organisationId);
		await send(organisationId, ngo?.user.email, ngo?.name, "/ngo/donation-verification");
	}
}
