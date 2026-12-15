import {NextRequest, NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Companies for the admin list. status: pending | approved | rejected
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("ngos");
		if (error) return response;

		const params = req.nextUrl.searchParams;
		const page = Math.max(1, Number(params.get("page")) || 1);
		const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 10));
		const search = params.get("search")?.trim();
		const status = params.get("status");

		const where: Prisma.CompanyWhereInput = {
			...(search ? {OR: [{name: {contains: search, mode: "insensitive"}}, {contactEmail: {contains: search, mode: "insensitive"}}, {contactName: {contains: search, mode: "insensitive"}}]} : {}),
			...(status === "pending" ? {approvedAt: null, rejectedAt: null} : status === "approved" ? {approvedAt: {not: null}} : status === "rejected" ? {rejectedAt: {not: null}} : {}),
		};

		const [data, total] = await Promise.all([
			prisma.company.findMany({
				where,
				orderBy: {createdAt: "desc"},
				skip: (page - 1) * limit,
				take: limit,
				select: {id: true, name: true, type: true, employeeCount: true, contactName: true, contactEmail: true, contactPhone: true, csrInterest: true, approvedAt: true, rejectedAt: true, createdAt: true, _count: {select: {Members: true}}},
			}),
			prisma.company.count({where}),
		]);

		return NextResponse.json({success: true, data, meta: {page, limit, total}}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
