import {NextRequest, NextResponse} from "next/server";
import {CompanyEnquiryStatus, Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("ngos");
		if (error) return response;

		const params = req.nextUrl.searchParams;
		const page = Math.max(1, Number(params.get("page")) || 1);
		const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 10));
		const status = params.get("status");

		const where: Prisma.CompanyEnquiryWhereInput = status && status in CompanyEnquiryStatus ? {status: status as CompanyEnquiryStatus} : {};
		const [data, total] = await Promise.all([prisma.companyEnquiry.findMany({where, orderBy: {createdAt: "desc"}, skip: (page - 1) * limit, take: limit}), prisma.companyEnquiry.count({where})]);

		return NextResponse.json({success: true, data, meta: {page, limit, total}}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
