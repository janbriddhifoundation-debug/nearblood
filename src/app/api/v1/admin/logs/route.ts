import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Audit trail, newest first, filterable by action, entity, actor/summary text and date range
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("logs");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 20, 1), 100);
		const action = searchParams.get("action");
		const entityType = searchParams.get("entityType");
		const search = searchParams.get("search")?.trim();
		const from = searchParams.get("from");
		const to = searchParams.get("to");

		const where: Prisma.AuditLogWhereInput = {};

		if (action) where.action = action;
		if (entityType) where.entityType = entityType;
		if (search) {
			where.OR = [
				{summary: {contains: search, mode: "insensitive"}},
				{actorEmail: {contains: search, mode: "insensitive"}},
				{entityId: {contains: search, mode: "insensitive"}},
			];
		}
		if (from || to) {
			where.createdAt = {
				...(from ? {gte: dayjs(from).startOf("day").toDate()} : {}),
				...(to ? {lte: dayjs(to).endOf("day").toDate()} : {}),
			};
		}

		const [logs, total, actions, entityTypes] = await Promise.all([
			prisma.auditLog.findMany({where, orderBy: {createdAt: "desc"}, skip: (page - 1) * pageSize, take: pageSize}),
			prisma.auditLog.count({where}),
			prisma.auditLog.findMany({distinct: ["action"], select: {action: true}, orderBy: {action: "asc"}}),
			prisma.auditLog.findMany({distinct: ["entityType"], select: {entityType: true}, orderBy: {entityType: "asc"}}),
		]);

		return NextResponse.json(
			{
				success: true,
				data: logs,
				pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)},
				filters: {actions: actions.map((row) => row.action), entityTypes: entityTypes.map((row) => row.entityType)},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
