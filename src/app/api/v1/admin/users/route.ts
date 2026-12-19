import {NextRequest, NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Admin: every account with its role, status and what it's linked to
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("users");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 100);
		const search = searchParams.get("search")?.trim();
		const role = searchParams.get("role");
		const status = searchParams.get("status");

		const where: Prisma.UserWhereInput = {};

		if (search) {
			where.OR = [{name: {contains: search, mode: "insensitive"}}, {email: {contains: search, mode: "insensitive"}}];
		}
		if (role === "none") where.role = null;
		// Picked "Register Your NGO" at sign-up but never submitted the NGO form
		else if (role === "ngo_unfinished") Object.assign(where, {role: "ngo", Organisation: {none: {}}});
		// Picked "Become a donor" but never submitted the donor form
		else if (role === "donor_unfinished") Object.assign(where, {role: "donor", Donor: {is: null}});
		else if (role) where.role = role;
		if (status) where.status = status;

		const [users, total, roleCounts, ngoUnfinished, donorUnfinished] = await Promise.all([
			prisma.user.findMany({
				where,
				orderBy: {createdAt: "desc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					name: true,
					email: true,
					image: true,
					role: true,
					staffRole: true,
					status: true,
					createdAt: true,
					Organisation: {select: {id: true, name: true, approvedAt: true}, take: 1},
					Donor: {select: {id: true, status: true, bloodGroup: true}},
					_count: {select: {requests: true}},
				},
			}),
			prisma.user.count({where}),
			prisma.user.groupBy({by: ["role"], _count: {_all: true}}),
			prisma.user.count({where: {role: "ngo", Organisation: {none: {}}}}),
			prisma.user.count({where: {role: "donor", Donor: {is: null}}}),
		]);

		const data = users.map(({Organisation, Donor, _count, ...user}) => ({
			...user,
			organisation: Organisation[0] ? {id: Organisation[0].id, name: Organisation[0].name, approved: !!Organisation[0].approvedAt} : null,
			donor: Donor,
			requestCount: _count.requests,
		}));

		return NextResponse.json(
			{
				success: true,
				data,
				pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)},
				roleCounts: {...Object.fromEntries(roleCounts.map((row) => [row.role ?? "none", row._count._all])), ngo_unfinished: ngoUnfinished, donor_unfinished: donorUnfinished},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
