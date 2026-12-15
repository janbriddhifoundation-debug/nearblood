import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getCompanyOverview} from "@/services/companyService";
import {logAudit} from "@/services/auditService";
import {notifyUsers} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailCompanyReviewed} from "@/services/messaging/emails";
import {companyRejectSchema} from "@/validationSchema/companySchema";
import {getCompanyLogoUrl, getWorkplaceJoinPath} from "@/data/Company";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response} = await requireAdmin("ngos");
		if (error) return response;
		const {id} = await params;

		const company = await prisma.company.findUnique({
			where: {id},
			include: {Offices: {orderBy: {createdAt: "asc"}}, User: {select: {name: true, email: true}}, _count: {select: {Members: true}}},
		});
		if (!company) return NextResponse.json({error: "Company not found"}, {status: 404});

		const overview = company.approvedAt ? await getCompanyOverview(id) : null;
		return NextResponse.json({success: true, company: {...company, logoUrl: getCompanyLogoUrl(company.logoFilekey), invitePath: getWorkplaceJoinPath(company.inviteCode)}, stats: overview?.stats ?? null}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

const reviewSchema = z.discriminatedUnion("action", [z.object({action: z.literal("approve")}), companyRejectSchema.extend({action: z.literal("reject")})]);

// Approve, or ask the company to fix its details
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("ngos");
		if (error) return response;
		const {id} = await params;

		const validationResult = reviewSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const company = await prisma.company.findUnique({where: {id}, select: {name: true, userId: true, approvedAt: true}});
		if (!company) return NextResponse.json({error: "Company not found"}, {status: 404});
		if (company.approvedAt) return NextResponse.json({error: "Already approved"}, {status: 400});

		const body = validationResult.data;
		if (body.action === "approve") {
			await prisma.company.update({where: {id}, data: {approvedAt: new Date(), rejectedAt: null, rejectReason: null}});
			await logAudit(user, {action: "COMPANY_APPROVED", entityType: "Company", entityId: id, summary: `Approved company ${company.name}`});
			await notifyUsers([company.userId], {type: "COMPANY_APPROVED", title: "Your company is approved", message: "Share your invite link so employees can join as blood donors.", link: "/company/dashboard"});
		} else {
			await prisma.company.update({where: {id}, data: {rejectedAt: new Date(), rejectReason: body.reason}});
			await logAudit(user, {action: "COMPANY_REJECTED", entityType: "Company", entityId: id, summary: `Asked ${company.name} to update its registration`, metadata: {reason: body.reason}});
			await notifyUsers([company.userId], {type: "COMPANY_REJECTED", title: "Your registration needs changes", message: body.reason, link: "/company/registration"});
		}
		runInBackground(() => emailCompanyReviewed(id, body.action === "approve"));

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
