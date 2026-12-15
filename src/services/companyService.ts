import {createHmac, randomBytes, randomInt} from "crypto";
import dayjs from "dayjs";
import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import {TCompanyDetails} from "@/validationSchema/companySchema";
import {WORK_EMAIL_CODE_TTL_MINUTES, WORK_EMAIL_MAX_ATTEMPTS, WORK_EMAIL_MAX_SENDS} from "@/data/Company";

// Short, unguessable code for the employee invite link (/workplace/<code>)
export async function generateInviteCode() {
	for (let attempt = 0; attempt < 5; attempt++) {
		const code = randomBytes(6).toString("base64url").replace(/[-_]/g, "x").toLowerCase().slice(0, 8);
		const exists = await prisma.company.findUnique({where: {inviteCode: code}, select: {id: true}});
		if (!exists) return code;
	}
	throw new Error("Couldn't create an invite code, please try again");
}

// Company fields from the registration/profile form (offices are saved separately)
export function companyData(details: TCompanyDetails) {
	return {
		name: details.name,
		type: details.type,
		industry: details.industry || null,
		registrationNo: details.registrationNo || null,
		website: details.website || null,
		employeeCount: details.employeeCount || null,
		address: details.address || null,
		contactName: details.contactName,
		designation: details.designation || null,
		contactEmail: details.contactEmail,
		contactPhone: details.contactPhone,
		emailDomains: [...new Set(details.emailDomains)],
		requireWorkEmail: details.requireWorkEmail,
		csrInterest: details.csrInterest,
	};
}

// Replace the office list, keeping offices whose name didn't change (employees point at them)
export async function saveOffices(tx: Prisma.TransactionClient, companyId: string, offices: TCompanyDetails["offices"]) {
	const existing = await tx.companyOffice.findMany({where: {companyId}, select: {id: true, locationName: true}});
	const keepNames = new Set(offices.map((office) => office.locationName));
	const existingNames = new Set(existing.map((office) => office.locationName));
	await tx.companyOffice.deleteMany({where: {companyId, id: {in: existing.filter((office) => !keepNames.has(office.locationName)).map((office) => office.id)}}});
	const toCreate = offices.filter((office) => !existingNames.has(office.locationName));
	if (toCreate.length) {
		await tx.companyOffice.createMany({data: toCreate.map((office) => ({companyId, locationName: office.locationName, latitude: office.latitude ?? null, longitude: office.longitude ?? null}))});
	}
}

// A donation counts for the company once the employee had joined it
type TMemberRow = {userId: string; joinedAt: Date};

async function getMemberDonations(members: TMemberRow[]) {
	if (members.length === 0) return [] as {userId: string; date: Date; units: number; kind: "request" | "camp"}[];
	const joinedAt = new Map(members.map((member) => [member.userId, member.joinedAt]));
	const userIds = members.map((member) => member.userId);

	const [certificates, campDonations] = await Promise.all([
		prisma.donationCertificate.findMany({
			where: {revokedAt: null, RequestDonor: {Donor: {userId: {in: userIds}}}},
			select: {generatedAt: true, RequestDonor: {select: {Donor: {select: {userId: true}}}}},
		}),
		prisma.eventRegistration.findMany({
			where: {status: "ATTENDED", Donor: {userId: {in: userIds}}},
			select: {updatedAt: true, unitsDonated: true, Event: {select: {eventDate: true}}, Donor: {select: {userId: true}}},
		}),
	]);

	const rows = [
		...certificates.map((certificate) => ({userId: certificate.RequestDonor.Donor?.userId ?? "", date: certificate.generatedAt, units: 1, kind: "request" as const})),
		...campDonations.map((registration) => ({userId: registration.Donor.userId ?? "", date: registration.Event.eventDate ?? registration.updatedAt, units: registration.unitsDonated || 1, kind: "camp" as const})),
	];
	return rows.filter((row) => {
		const joined = joinedAt.get(row.userId);
		return !!joined && row.date >= dayjs(joined).startOf("day").toDate();
	});
}

// Everything the company dashboard shows. Totals only, except people who chose to share their name.
export async function getCompanyOverview(companyId: string) {
	const members = await prisma.companyMember.findMany({
		where: {companyId},
		select: {
			userId: true,
			joinedAt: true,
			department: true,
			shareName: true,
			shareBloodGroup: true,
			Office: {select: {locationName: true}},
			User: {select: {name: true, Donor: {select: {status: true, bloodGroup: true, isAvailable: true}}}},
		},
		orderBy: {joinedAt: "desc"},
	});

	const donations = await getMemberDonations(members);
	const yearStart = dayjs().startOf("year").toDate();
	const donationsByUser = new Map<string, number>();
	donations.forEach((donation) => donationsByUser.set(donation.userId, (donationsByUser.get(donation.userId) ?? 0) + donation.units));

	const approvedDonors = members.filter((member) => member.User.Donor?.status === "APPROVED");
	const bloodGroups: Record<string, number> = {};
	approvedDonors.forEach((member) => {
		const group = member.User.Donor?.bloodGroup;
		if (group) bloodGroups[group] = (bloodGroups[group] ?? 0) + 1;
	});

	// Last 12 months of units donated, oldest first
	const months = Array.from({length: 12}, (_, index) => dayjs().subtract(11 - index, "month").startOf("month"));
	const monthly = months.map((month) => ({
		month: month.format("MMM YY"),
		units: donations.filter((donation) => dayjs(donation.date).isSame(month, "month")).reduce((sum, donation) => sum + donation.units, 0),
	}));

	const byOffice = new Map<string, number>();
	const byDepartment = new Map<string, number>();
	members.forEach((member) => {
		const units = donationsByUser.get(member.userId) ?? 0;
		const office = member.Office?.locationName ?? "Not set";
		const department = member.department?.trim() || "Not set";
		byOffice.set(office, (byOffice.get(office) ?? 0) + units);
		byDepartment.set(department, (byDepartment.get(department) ?? 0) + units);
	});
	const ranked = (map: Map<string, number>) =>
		[...map.entries()]
			.map(([name, units]) => ({name, units}))
			.filter((row) => row.units > 0)
			.sort((a, b) => b.units - a.units)
			.slice(0, 10);

	return {
		stats: {
			enrolled: members.length,
			registeredDonors: members.filter((member) => !!member.User.Donor).length,
			approvedDonors: approvedDonors.length,
			availableNow: approvedDonors.filter((member) => member.User.Donor?.isAvailable).length,
			unitsAllTime: donations.reduce((sum, donation) => sum + donation.units, 0),
			unitsThisYear: donations.filter((donation) => donation.date >= yearStart).reduce((sum, donation) => sum + donation.units, 0),
			campDonations: donations.filter((donation) => donation.kind === "camp").length,
			requestDonations: donations.filter((donation) => donation.kind === "request").length,
		},
		bloodGroups,
		monthly,
		byOffice: ranked(byOffice),
		byDepartment: ranked(byDepartment),
		// Only people who agreed to be named; blood group only with its own consent
		namedMembers: members
			.filter((member) => member.shareName)
			.map((member) => ({
				name: member.User.name ?? "Employee",
				department: member.department ?? null,
				office: member.Office?.locationName ?? null,
				bloodGroup: member.shareBloodGroup ? (member.User.Donor?.bloodGroup ?? null) : null,
				donorStatus: member.User.Donor?.status ?? null,
				units: donationsByUser.get(member.userId) ?? 0,
				joinedAt: member.joinedAt,
			})),
		hiddenMembers: members.filter((member) => !member.shareName).length,
	};
}

// Company logo for a donor's certificate: only if they belonged to an approved company when it was issued
export async function getCertificateCompany(donorUserId: string | null | undefined, issuedAt: Date) {
	if (!donorUserId) return null;
	const member = await prisma.companyMember.findUnique({
		where: {userId: donorUserId},
		select: {joinedAt: true, Company: {select: {name: true, logoFilekey: true, approvedAt: true}}},
	});
	if (!member?.Company.approvedAt || member.joinedAt > issuedAt) return null;
	return {name: member.Company.name, logoFilekey: member.Company.logoFilekey};
}

// Work email codes (same approach as phone login codes)
const hashCode = (email: string, code: string) =>
	createHmac("sha256", process.env.AUTH_SECRET ?? "nearblood")
		.update(`${email.toLowerCase()}:${code}`)
		.digest("hex");

export async function createWorkEmailCode(userId: string, companyId: string, email: string) {
	const recent = await prisma.workEmailCode.count({where: {userId, createdAt: {gte: dayjs().subtract(15, "minute").toDate()}}});
	if (recent >= WORK_EMAIL_MAX_SENDS) return {error: "Too many codes sent. Please wait 15 minutes and try again."} as const;
	const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
	await prisma.workEmailCode.create({data: {userId, companyId, email: email.toLowerCase(), codeHash: hashCode(email, code), expiresAt: dayjs().add(WORK_EMAIL_CODE_TTL_MINUTES, "minute").toDate()}});
	return {code} as const;
}

export async function checkWorkEmailCode(userId: string, companyId: string, email: string, code: string) {
	const latest = await prisma.workEmailCode.findFirst({where: {userId, companyId, email: email.toLowerCase(), usedAt: null}, orderBy: {createdAt: "desc"}});
	if (!latest || latest.expiresAt < new Date() || latest.attempts >= WORK_EMAIL_MAX_ATTEMPTS) return {ok: false, error: "This code has expired. Please ask for a new one."} as const;
	if (latest.codeHash !== hashCode(email, code)) {
		await prisma.workEmailCode.update({where: {id: latest.id}, data: {attempts: {increment: 1}}});
		return {ok: false, error: "That code isn't right. Please check the email and try again."} as const;
	}
	await prisma.workEmailCode.update({where: {id: latest.id}, data: {usedAt: new Date()}});
	return {ok: true} as const;
}
