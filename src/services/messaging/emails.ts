import dayjs from "dayjs";
import {prisma} from "../../../prisma/prisma";
import {sendEmail} from "@/services/messaging/emailService";
import {appUrl, emailButton, emailDetails, emailParagraph, escapeHtml} from "@/services/messaging/emailLayout";
import {possessive} from "@/data/Company";
import type {TContactMessage} from "@/validationSchema/contactSchema";

// One function per important event. Each looks up who to send to and never throws.

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

// The Google account that registered the NGO
async function getNgoOwner(organisationId: string) {
	return prisma.organisation.findUnique({where: {id: organisationId}, select: {name: true, user: {select: {email: true, name: true}}}});
}

// throwOnError: used by the admin "Resend approval email" button so it can show what went wrong
export async function emailNgoApproved(organisationId: string, options: {throwOnError?: boolean} = {}) {
	const ngo = await getNgoOwner(organisationId);
	if (!ngo) return false;
	return sendEmail({
		to: ngo.user.email,
		template: "ngo_approved",
		subject: `${ngo.name} is approved on NearBlood`,
		heading: "Your organisation is approved",
		preheader: "You can now see blood requests near you and manage donors.",
		relatedType: "Organisation",
		relatedId: organisationId,
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(ngo.user.name ?? "")},`),
			emailParagraph(`<strong>${escapeHtml(ngo.name)}</strong> has been verified and approved. You can now see blood requests near the areas you cover, assign donors, run blood camps and issue certificates.`),
			emailParagraph("One more step: add your bank account under <strong>Donations Received</strong> so people whose requests you fulfil can thank you with a donation."),
			emailButton("Open your dashboard", appUrl("/ngo/dashboard")),
		].join(""),
	}, options);
}

export async function emailNgoBankReviewed(organisationId: string, verified: boolean, reviewNote?: string | null) {
	const ngo = await getNgoOwner(organisationId);
	if (!ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: verified ? "ngo_bank_verified" : "ngo_bank_rejected",
		subject: verified ? "Your bank details are verified" : "Please update your bank details",
		heading: verified ? "Bank details verified" : "Your bank details need changes",
		relatedType: "Organisation",
		relatedId: organisationId,
		bodyHtml: [
			emailParagraph(
				verified
					? `Donations for <strong>${escapeHtml(ngo.name)}</strong> will now be paid to your verified bank account. People whose blood requests you fulfil can thank you with a donation.`
					: `We couldn't verify the bank details for <strong>${escapeHtml(ngo.name)}</strong>.${reviewNote ? ` Reason: ${escapeHtml(reviewNote)}` : ""}`,
			),
			emailButton(verified ? "View donations" : "Update bank details", appUrl("/ngo/donations?tab=bank")),
		].join(""),
	});
}

export async function emailDonorApproved(donorId: string) {
	const donor = await prisma.donor.findUnique({where: {id: donorId}, select: {name: true, email: true, bloodGroup: true, User: {select: {email: true}}, Organisation: {select: {name: true}}}});
	if (!donor) return;
	await sendEmail({
		to: donor.User?.email ?? donor.email,
		template: "donor_approved",
		subject: "You're now an active blood donor",
		heading: `Welcome, ${donor.name ?? "donor"}!`,
		relatedType: "Donor",
		relatedId: donorId,
		bodyHtml: [
			emailParagraph(`<strong>${escapeHtml(donor.Organisation?.name ?? "Your NGO")}</strong> approved you as a ${escapeHtml(donor.bloodGroup)} blood donor. They'll contact you when someone nearby needs your blood group.`),
			emailParagraph("Keep your phone number and availability up to date in your donor dashboard."),
			emailButton("Open donor dashboard", appUrl("/donor/dashboard")),
		].join(""),
	});
}

export async function emailCertificateIssued(requestDonorId: string) {
	const record = await prisma.requestDonors.findUnique({
		where: {id: requestDonorId},
		select: {requestId: true, donorId: true, Donor: {select: {name: true, email: true, User: {select: {email: true}}}}, Organisation: {select: {name: true}}, DonationCertificate: {select: {certificateNumber: true}}},
	});
	if (!record?.Donor || !record.DonationCertificate) return;
	await sendEmail({
		to: record.Donor.User?.email ?? record.Donor.email,
		template: "certificate_issued",
		subject: `Your blood donation certificate ${record.DonationCertificate.certificateNumber}`,
		heading: "Thank you for donating blood",
		relatedType: "RequestDonors",
		relatedId: requestDonorId,
		requestId: record.requestId ?? undefined,
		recipientId: record.donorId ?? undefined,
		bodyHtml: [
			emailParagraph(`Dear ${escapeHtml(record.Donor.name ?? "donor")}, ${escapeHtml(record.Organisation?.name ?? "your NGO")} has issued your donation certificate <strong>${escapeHtml(record.DonationCertificate.certificateNumber)}</strong>. Your donation helps save lives.`),
			emailButton(record.Donor.User ? "View and download" : "Verify certificate", record.Donor.User ? appUrl(`/donor/certificates/${requestDonorId}`) : appUrl(`/view-certificate/${encodeURIComponent(record.DonationCertificate.certificateNumber)}`)),
		].join(""),
	});
}

export async function emailRequestFulfilled(requestId: string) {
	const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true, user: {select: {email: true, name: true}}}});
	if (!request) return;
	await sendEmail({
		to: request.user.email,
		template: "request_fulfilled",
		subject: `Your blood request ${request.id} is fulfilled`,
		heading: "Your blood request is fulfilled",
		relatedType: "Request",
		relatedId: requestId,
		requestId,
		recipientId: request.userId,
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(request.user.name ?? "")}, we're glad your request <strong>${escapeHtml(request.id)}</strong> was fulfilled. We hope the patient recovers soon.`),
			emailParagraph("Volunteers at the NGO found and coordinated the donors for you. If you'd like to, you can thank them with a donation of any amount."),
			emailButton("Thank the NGO", appUrl(`/user/request/${request.id}/donate`)),
		].join(""),
	});
}

export async function emailDonationReceipt(donationId: string) {
	const donation = await prisma.donation.findUnique({
		where: {id: donationId},
		select: {receiptNumber: true, requestId: true, payerName: true, payerEmail: true, amountPaise: true, processingFeePaise: true, totalPaise: true, gateway: true, gatewayPaymentId: true, paidAt: true, Organisation: {select: {name: true}}},
	});
	if (!donation) return;
	await sendEmail({
		to: donation.payerEmail,
		template: "donation_receipt",
		subject: `Receipt ${donation.receiptNumber}: your donation to ${donation.Organisation.name}`,
		heading: "Thank you for your donation",
		preheader: `${rupees(donation.totalPaise)} paid. Receipt ${donation.receiptNumber}.`,
		relatedType: "Donation",
		relatedId: donationId,
		bodyHtml: [
			emailParagraph(`Dear ${escapeHtml(donation.payerName ?? "friend")}, thank you for supporting <strong>${escapeHtml(donation.Organisation.name)}</strong>.`),
			emailDetails([
				["Receipt number", donation.receiptNumber],
				["Date", donation.paidAt ? dayjs(donation.paidAt).format("DD MMM YYYY, hh:mm A") : "-"],
				["Donated to", donation.Organisation.name ?? "-"],
				["For blood request", donation.requestId],
				["Donation", rupees(donation.amountPaise)],
				["Payment processing charge", rupees(donation.processingFeePaise)],
				["Total paid", rupees(donation.totalPaise)],
				["Payment reference", donation.gatewayPaymentId ?? "-"],
			]),
			emailParagraph('<span style="font-size:13px;color:#6b7280;">This is a payment receipt, not a tax receipt.</span>'),
			emailButton("View receipt", appUrl(`/user/donations/${donationId}`)),
		].join(""),
	});
}

export async function emailDonationReceivedNgo(donationId: string) {
	const donation = await prisma.donation.findUnique({where: {id: donationId}, select: {organisationId: true, requestId: true, payerName: true, message: true, ngoAmountPaise: true}});
	if (!donation || !donation.ngoAmountPaise) return; // 0 = donation to NearBlood itself, no NGO share
	const ngo = await getNgoOwner(donation.organisationId);
	if (!ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "donation_received_ngo",
		subject: `New donation of ${rupees(donation.ngoAmountPaise)} for ${ngo.name}`,
		heading: "You received a donation",
		relatedType: "Donation",
		relatedId: donationId,
		bodyHtml: [
			emailParagraph(`${escapeHtml(donation.payerName ?? "A requester")} thanked you for fulfilling blood request <strong>${escapeHtml(donation.requestId)}</strong>. Your share of <strong>${rupees(donation.ngoAmountPaise)}</strong> will be in your next payout.`),
			donation.message ? emailParagraph(`Their message: <em>&ldquo;${escapeHtml(donation.message)}&rdquo;</em>`) : "",
			emailButton("View donations", appUrl("/ngo/donations")),
		].join(""),
	});
}

export async function emailPayoutSent(payoutId: string) {
	const payout = await prisma.ngoPayout.findUnique({where: {id: payoutId}, select: {organisationId: true, amountPaise: true, utr: true, paidOn: true, _count: {select: {Donations: true}}}});
	if (!payout) return;
	const ngo = await getNgoOwner(payout.organisationId);
	if (!ngo) return;
	await sendEmail({
		to: ngo.user.email,
		template: "ngo_payout",
		subject: `Payout of ${rupees(payout.amountPaise)} sent to ${ngo.name}`,
		heading: "Payout sent",
		relatedType: "NgoPayout",
		relatedId: payoutId,
		bodyHtml: [
			emailParagraph(`We've transferred your share of recent donations to your verified bank account.`),
			emailDetails([
				["Amount", rupees(payout.amountPaise)],
				["Sent on", dayjs(payout.paidOn).format("DD MMM YYYY")],
				["Bank reference (UTR)", payout.utr],
				["Donations covered", String(payout._count.Donations)],
			]),
			emailButton("View payouts", appUrl("/ngo/donations?tab=payouts")),
		].join(""),
	});
}

export async function emailSupportReply(ticketId: string, link: string) {
	const ticket = await prisma.supportTicket.findUnique({where: {id: ticketId}, select: {subject: true, User: {select: {email: true, name: true}}}});
	if (!ticket) return;
	await sendEmail({
		to: ticket.User.email,
		template: "support_reply",
		subject: `Re: ${ticket.subject}`,
		heading: "NearBlood support replied",
		relatedType: "SupportTicket",
		relatedId: ticketId,
		bodyHtml: [emailParagraph(`Hello ${escapeHtml(ticket.User.name ?? "")}, our team replied to your ticket <strong>${escapeHtml(ticket.subject)}</strong>.`), emailButton("Read the reply", appUrl(link))].join(""),
	});
}

export async function emailStaffAdded(email: string, staffRoleLabel: string) {
	await sendEmail({
		to: email,
		template: "staff_added",
		subject: "You've been given access to the NearBlood admin dashboard",
		heading: "Welcome to the NearBlood team",
		relatedType: "User",
		bodyHtml: [emailParagraph(`You've been added as <strong>${escapeHtml(staffRoleLabel)}</strong>. Sign in with this Google account to open the admin dashboard.`), emailButton("Sign in", appUrl("/"))].join(""),
	});
}

// Picked "Register Your NGO" at sign-up but never submitted the NGO form (daily cron, see api/cron/daily)
export async function emailNgoRegistrationReminder(userId: string) {
	const user = await prisma.user.findUnique({where: {id: userId}, select: {email: true, name: true}});
	if (!user) return false;
	return sendEmail({
		to: user.email,
		template: "ngo_registration_reminder",
		subject: "Finish registering your NGO on NearBlood",
		heading: "Your NGO registration isn't finished",
		preheader: "It takes about 5 minutes. Or switch to a donor account if you signed up for yourself.",
		relatedType: "User",
		relatedId: userId,
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(user.name ?? "")},`),
			emailParagraph("You signed up on NearBlood to register an organisation, but the NGO registration form hasn't been submitted yet. It takes about 5 minutes, and you can upload the documents later if they aren't handy."),
			emailButton("Finish NGO registration", appUrl("/ngo/registration")),
			emailParagraph("Signed up for yourself rather than for an organisation? Open the same page and choose <strong>Sign Up as a Donor or Requester Instead</strong>."),
		].join(""),
	});
}

// Picked "Become a donor" at sign-up but never submitted the donor form (daily cron, see api/cron/daily)
export async function emailDonorRegistrationReminder(userId: string) {
	const user = await prisma.user.findUnique({where: {id: userId}, select: {email: true, name: true}});
	if (!user) return false;
	return sendEmail({
		to: user.email,
		template: "donor_registration_reminder",
		subject: "Finish your donor sign-up on NearBlood",
		heading: "You're one step away from becoming a donor",
		preheader: "It takes 2 minutes. We only contact you when someone near you needs your blood group.",
		relatedType: "User",
		relatedId: userId,
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(user.name ?? "")},`),
			emailParagraph("You signed up on NearBlood to donate blood, but your donor details haven't been submitted yet. It takes about 2 minutes: your blood group, phone number and area."),
			emailParagraph("If no NGO works in your area yet, you can still finish: you'll join the waiting list and we'll connect you as soon as one joins."),
			emailButton("Finish donor sign-up", appUrl("/donor/registration")),
		].join(""),
	});
}

// Workplace programme -------------------------------------------------------------

export async function emailCompanyReviewed(companyId: string, approved: boolean) {
	const company = await prisma.company.findUnique({where: {id: companyId}, select: {name: true, rejectReason: true, contactName: true, User: {select: {email: true, name: true}}}});
	if (!company) return false;
	return sendEmail({
		to: company.User.email,
		template: approved ? "company_approved" : "company_rejected",
		subject: approved ? `${possessive(company.name)} employee blood donor programme is live` : `Please update ${possessive(company.name)} registration on NearBlood`,
		heading: approved ? "Your company is approved" : "Your registration needs a few changes",
		preheader: approved ? "Share your invite link so employees can join as blood donors." : "Fix the details below and submit again.",
		relatedType: "Company",
		relatedId: companyId,
		bodyHtml: (approved
			? [
					emailParagraph(`Hello ${escapeHtml(company.User.name ?? company.contactName)},`),
					emailParagraph(`<strong>${escapeHtml(company.name)}</strong> is approved on NearBlood. Your dashboard has an invite link and QR code: share them on your intranet, email or notice boards so employees can join as blood donors.`),
					emailParagraph("You'll see enrolment and donations as totals. Employees choose whether to show you their name."),
					emailButton("Open your dashboard", appUrl("/company/dashboard")),
				]
			: [
					emailParagraph(`Hello ${escapeHtml(company.User.name ?? company.contactName)},`),
					emailParagraph(`We couldn't approve <strong>${escapeHtml(company.name)}</strong> yet.${company.rejectReason ? ` Reason: ${escapeHtml(company.rejectReason)}` : ""}`),
					emailButton("Update your details", appUrl("/company/registration")),
				]
		).join(""),
	});
}

export async function emailWorkEmailCode(to: string, companyName: string, code: string) {
	return sendEmail(
		{
			to,
			template: "work_email_code",
			subject: `${code} is your NearBlood work email code`,
			heading: "Confirm your work email",
			preheader: `Use ${code} to join ${possessive(companyName)} blood donor programme.`,
			relatedType: "Company",
			bodyHtml: [
				emailParagraph(`Use this code to confirm you work at <strong>${escapeHtml(companyName)}</strong> and join its blood donor programme on NearBlood:`),
				`<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0">${escapeHtml(code)}</p>`,
				emailParagraph("The code expires in 15 minutes. If you didn't ask for it, you can ignore this email."),
			].join(""),
		},
		{throwOnError: true},
	);
}

// New "talk to us" / camp / CSR enquiry: tell the team, and confirm to the person who sent it
export async function emailCompanyEnquiry(enquiryId: string, teamEmail: string | null) {
	const enquiry = await prisma.companyEnquiry.findUnique({where: {id: enquiryId}});
	if (!enquiry) return;
	const kindLabel = {PROGRAMME: "Employee donor programme", CAMP: "Blood donation camp at the office", CSR: "CSR partnership", DONATION: "Donation to NearBlood", OTHER: "Other"}[enquiry.kind];
	const details: [string, string][] = [
		["Topic", kindLabel],
		["Name", enquiry.name],
		["Company", enquiry.companyName],
		["Email", enquiry.email],
		["Phone", enquiry.phone || "-"],
		["City", enquiry.city || "-"],
		["Message", enquiry.message || "-"],
	];
	if (teamEmail) {
		await sendEmail({
			to: teamEmail,
			template: "company_enquiry_team",
			subject: `Company enquiry: ${enquiry.companyName} (${kindLabel})`,
			heading: "New company enquiry",
			relatedType: "CompanyEnquiry",
			relatedId: enquiryId,
			bodyHtml: [emailDetails(details), emailButton("Open in admin", appUrl("/admin/company-management?tab=enquiries"))].join(""),
		});
	}
	await sendEmail({
		to: enquiry.email,
		template: "company_enquiry_received",
		subject: "We received your message - NearBlood",
		heading: "Thank you for reaching out",
		relatedType: "CompanyEnquiry",
		relatedId: enquiryId,
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(enquiry.name)},`),
			emailParagraph(`Thank you for your interest in working with NearBlood on <strong>${escapeHtml(kindLabel.toLowerCase())}</strong>. Our team will reply by email within 2 working days.`),
			emailParagraph("You can already register your company and invite employees: it's free."),
			emailButton("Register your company", appUrl("/for-companies")),
		].join(""),
	});
}

export async function emailTest(to: string) {
	return sendEmail(
		{
			to,
			template: "test",
			subject: "NearBlood test email",
			heading: "Email is working",
			bodyHtml: [emailParagraph("This is a test from NearBlood's admin settings. If you can read this, outgoing email is set up correctly."), emailButton("Open NearBlood", appUrl("/"))].join(""),
		},
		{throwOnError: true},
	);
}

// Contact form (/contact): the message to the support inbox, and a receipt to the visitor
export async function emailContactMessage(contact: TContactMessage, teamEmail: string | null) {
	if (teamEmail) {
		await sendEmail({
			to: teamEmail,
			replyTo: contact.email,
			template: "contact_message_team",
			subject: `Contact form: ${contact.topic} - ${contact.name}`,
			heading: "New message from the contact form",
			bodyHtml: [
				emailDetails([
					["Topic", contact.topic],
					["Name", contact.name],
					["Email", contact.email],
				]),
				emailParagraph(escapeHtml(contact.message).replace(/\n/g, "<br>")),
				emailParagraph("Reply to this email to answer them directly."),
			].join(""),
		});
	}
	await sendEmail({
		to: contact.email,
		template: "contact_message_received",
		subject: "We received your message - NearBlood",
		heading: "Thank you for writing to us",
		bodyHtml: [
			emailParagraph(`Hello ${escapeHtml(contact.name)},`),
			emailParagraph(`We've received your message about <strong>${escapeHtml(contact.topic.toLowerCase())}</strong>. Our team will reply by email within 2 working days.`),
			emailParagraph("In a medical emergency, please also contact the hospital and nearby blood banks directly."),
		].join(""),
	});
}
