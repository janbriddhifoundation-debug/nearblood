import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {checkWorkEmailCode} from "@/services/companyService";
import {notifyUsers} from "@/services/notificationService";
import {workplaceJoinSchema} from "@/validationSchema/companySchema";
import {emailDomainOf} from "@/data/Company";
import {isPersonalRole} from "@/utils/roleRoutes";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{code: string}>};

const joinBodySchema = workplaceJoinSchema.extend({
	workEmail: z.string().trim().email().optional().or(z.literal("")),
	emailCode: z.string().trim().optional().or(z.literal("")),
});

// Join (or switch to) a company's blood donor programme. One workplace per person.
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!isPersonalRole(user.role)) return NextResponse.json({error: "Please sign in with your personal account to join as a donor"}, {status: 403});

		const {code} = await params;
		const company = await prisma.company.findFirst({
			where: {inviteCode: code, approvedAt: {not: null}},
			select: {id: true, name: true, requireWorkEmail: true, emailDomains: true, userId: true, Offices: {select: {id: true}}},
		});
		if (!company) return NextResponse.json({error: "This invite link isn't active"}, {status: 404});

		const validationResult = joinBodySchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}
		const {officeId, department, shareName, shareBloodGroup, workEmail, emailCode} = validationResult.data;

		if (officeId && !company.Offices.some((office) => office.id === officeId)) {
			return NextResponse.json({error: "Choose one of the listed offices"}, {status: 400});
		}

		let verifiedEmail: string | null = null;
		if (company.requireWorkEmail) {
			if (!workEmail || !emailCode) return NextResponse.json({error: "Confirm your work email first"}, {status: 400});
			if (!company.emailDomains.includes(emailDomainOf(workEmail))) return NextResponse.json({error: "Use your work email address"}, {status: 400});
			const check = await checkWorkEmailCode(user.id, company.id, workEmail, emailCode);
			if (!check.ok) return NextResponse.json({error: check.error}, {status: 400});
			verifiedEmail = workEmail.toLowerCase();
		}

		const existing = await prisma.companyMember.findUnique({where: {userId: user.id}, select: {companyId: true}});
		const data = {
			companyId: company.id,
			officeId: officeId || null,
			department: department || null,
			shareName,
			// Blood group is only ever shared together with the name
			shareBloodGroup: shareName && shareBloodGroup,
			workEmail: verifiedEmail,
			workEmailVerifiedAt: verifiedEmail ? new Date() : null,
		};
		await prisma.companyMember.upsert({
			where: {userId: user.id},
			// Switching company restarts the count from today
			update: existing?.companyId === company.id ? data : {...data, joinedAt: new Date()},
			create: {...data, userId: user.id},
		});

		if (existing?.companyId !== company.id) {
			await notifyUsers([company.userId], {type: "COMPANY_MEMBER_JOINED", title: "An employee joined your programme", message: shareName ? `${user.name ?? "An employee"} joined ${company.name}'s blood donor programme.` : `A new employee joined ${company.name}'s blood donor programme.`, link: "/company/employees"});
		}

		return NextResponse.json({success: true, hasDonorProfile: !!user.donorId}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
