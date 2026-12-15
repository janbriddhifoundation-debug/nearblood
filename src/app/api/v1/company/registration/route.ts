import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {requireRole} from "@/services/userService";
import {companyData, generateInviteCode, saveOffices} from "@/services/companyService";
import {notifyAdmins} from "@/services/notificationService";
import {companyRegistrationSchema} from "@/validationSchema/companySchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

const COMPANY_SELECT = {
	id: true,
	name: true,
	type: true,
	industry: true,
	registrationNo: true,
	website: true,
	employeeCount: true,
	address: true,
	contactName: true,
	designation: true,
	contactEmail: true,
	contactPhone: true,
	emailDomains: true,
	requireWorkEmail: true,
	csrInterest: true,
	approvedAt: true,
	rejectedAt: true,
	rejectReason: true,
	createdAt: true,
	Offices: {select: {id: true, locationName: true, latitude: true, longitude: true}, orderBy: {createdAt: "asc" as const}},
};

// The signed-in company account's registration (to show its status, or prefill a resubmission after changes were asked for)
export async function GET() {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		const company = await prisma.company.findUnique({where: {userId: user.id}, select: COMPANY_SELECT});
		return NextResponse.json({success: true, company}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Register the company (or resubmit after an admin asked for changes)
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;

		const validationResult = companyRegistrationSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const existing = await prisma.company.findUnique({where: {userId: user.id}, select: {id: true, approvedAt: true, rejectedAt: true}});
		if (existing && !existing.rejectedAt) {
			return NextResponse.json({error: existing.approvedAt ? "Your company is already approved" : "Your registration is already being reviewed"}, {status: 409});
		}

		const details = validationResult.data;
		const company = await prisma.$transaction(async (tx) => {
			const saved = existing
				? await tx.company.update({where: {id: existing.id}, data: {...companyData(details), rejectedAt: null, rejectReason: null, termsAcceptedAt: new Date()}})
				: await tx.company.create({data: {...companyData(details), userId: user.id, inviteCode: await generateInviteCode(), termsAcceptedAt: new Date()}});
			await saveOffices(tx, saved.id, details.offices);
			return saved;
		});

		await notifyAdmins({
			type: "COMPANY_REGISTERED",
			title: existing ? "Company resubmitted for approval" : "New company awaiting approval",
			message: `${company.name} wants to run an employee blood donor programme.`,
			link: `/admin/company-management?company=${company.id}`,
		});

		return NextResponse.json({success: true}, {status: existing ? 200 : 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
