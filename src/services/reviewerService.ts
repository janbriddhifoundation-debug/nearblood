import {prisma} from "../../prisma/prisma";
import {getIntegration} from "@/services/integrationService";
import {safeEqual} from "@/utils/encryption";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";

// Checks a reviewer email + password against Admin -> Settings -> Reviewer access. Returns the account, or null.
export async function verifyReviewerLogin(email: string, password: string) {
	const {config, secrets} = await getIntegration("reviewer");
	const normalisedEmail = email.trim().toLowerCase();
	if (!config.enabled || !config.email || !secrets.password) return null;
	if (!safeEqual(normalisedEmail, config.email) || !safeEqual(password, secrets.password)) return null;

	// A personal (requester) account; never changes the role of an existing account
	const user = await prisma.user.upsert({
		where: {email: normalisedEmail},
		update: {},
		create: {email: normalisedEmail, name: "Payment reviewer", role: "user"},
		select: {id: true, email: true, name: true, role: true},
	});
	if (user.role === "admin") return null; // never hand out admin access through this sign-in

	await ensureDemoRequest(user.id);
	return user;
}

// One fulfilled demo request per reviewer, so the thank-you donation checkout can be reached
export async function ensureDemoRequest(userId: string) {
	const existing = await prisma.request.findFirst({where: {userId, notes: DEMO_REQUEST_MARKER}, select: {id: true}});
	if (existing) return existing.id;

	const request = await prisma.request.create({
		data: {
			userId,
			patientName: "Demo patient (payment review)",
			bloodGroup: "O+",
			units: 1,
			urgency: "normal",
			hospital: "Demo hospital",
			locationName: "Demo",
			requirementDate: new Date(),
			reason: "Demo request so payment reviewers can see the donation checkout",
			notes: DEMO_REQUEST_MARKER,
		},
		select: {id: true},
	});
	await prisma.requestActivity.createMany({
		data: [
			{requestId: request.id, activity: "REQUEST_SENT"},
			{requestId: request.id, activity: "REQUEST_CLOSED", createdAt: new Date(Date.now() + 1000)},
		],
	});
	return request.id;
}
