import {NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Feedback requesters left when closing their request: material for testimonials (ask them before publishing)
export async function GET() {
	try {
		const {error, response} = await requireAdmin("content");
		if (error) return response;

		const rows = await prisma.request.findMany({
			where: {feedback: {not: null}},
			orderBy: {updatedAt: "desc"},
			take: 30,
			select: {id: true, feedback: true, updatedAt: true, locationName: true, user: {select: {name: true, email: true}}},
		});

		return NextResponse.json({success: true, data: rows.filter((row) => (row.feedback ?? "").trim().length > 0)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
