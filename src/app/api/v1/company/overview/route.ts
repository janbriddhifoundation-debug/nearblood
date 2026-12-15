import {NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {requireRole} from "@/services/userService";
import {getCompanyOverview} from "@/services/companyService";
import {getCompanyLogoUrl} from "@/data/Company";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Company dashboard: invite details plus enrolment and donation totals
export async function GET() {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		if (!user.companyId) return NextResponse.json({error: "Your company isn't approved yet"}, {status: 403});

		const [company, overview] = await Promise.all([
			prisma.company.findUnique({where: {id: user.companyId}, select: {name: true, inviteCode: true, requireWorkEmail: true, emailDomains: true, logoFilekey: true, approvedAt: true}}),
			getCompanyOverview(user.companyId),
		]);
		if (!company) return NextResponse.json({error: "Company not found"}, {status: 404});

		return NextResponse.json({success: true, company: {...company, logoUrl: getCompanyLogoUrl(company.logoFilekey)}, ...overview}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
