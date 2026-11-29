import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {NgoEventStatus, Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Admin: every NGO's camps, with totals
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("events");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 100);
		const search = searchParams.get("search")?.trim();
		const status = searchParams.get("status");
		const organisationId = searchParams.get("organisationId");
		const when = searchParams.get("when");
		const featured = searchParams.get("featured");
		const today = dayjs().startOf("day").toDate();

		const where: Prisma.NgoEventWhereInput = {};

		if (search) {
			where.OR = [{eventName: {contains: search, mode: "insensitive"}}, {venueName: {contains: search, mode: "insensitive"}}, {Organisation: {name: {contains: search, mode: "insensitive"}}}];
		}
		if (status && Object.values(NgoEventStatus).includes(status as NgoEventStatus)) where.status = status as NgoEventStatus;
		if (organisationId) where.organisationId = organisationId;
		if (when === "upcoming") where.eventDate = {gte: today};
		if (when === "past") where.eventDate = {lt: today};
		if (featured === "yes") where.isFeatured = true;

		const [events, total, totals, upcoming, featuredCount, organisations] = await Promise.all([
			prisma.ngoEvent.findMany({
				where,
				orderBy: {eventDate: when === "past" ? "desc" : "asc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					eventName: true,
					eventDate: true,
					venueName: true,
					status: true,
					isFeatured: true,
					donorsRequired: true,
					registeredDonors: true,
					actualDonors: true,
					unitsCollected: true,
					Organisation: {select: {id: true, name: true}},
				},
			}),
			prisma.ngoEvent.count({where}),
			prisma.ngoEvent.aggregate({_count: {_all: true}, _sum: {registeredDonors: true, actualDonors: true, unitsCollected: true}}),
			prisma.ngoEvent.count({where: {eventDate: {gte: today}, status: {not: "CLOSED"}}}),
			prisma.ngoEvent.count({where: {isFeatured: true, eventDate: {gte: today}}}),
			prisma.organisation.findMany({where: {approvedAt: {not: null}}, select: {id: true, name: true}, orderBy: {name: "asc"}}),
		]);

		return NextResponse.json(
			{
				success: true,
				data: events,
				pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)},
				summary: {
					totalCamps: totals._count._all,
					upcomingCamps: upcoming,
					featuredUpcoming: featuredCount,
					registeredDonors: totals._sum.registeredDonors ?? 0,
					actualDonors: totals._sum.actualDonors ?? 0,
					unitsCollected: totals._sum.unitsCollected ?? 0,
				},
				organisations,
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
