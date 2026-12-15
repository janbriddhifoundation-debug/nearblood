import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

const updateSchema = z.object({status: z.enum(["NEW", "CONTACTED", "CLOSED"]), adminNote: z.string().trim().max(1000).optional().or(z.literal(""))});

export async function PATCH(req: NextRequest, {params}: {params: Promise<{id: string}>}) {
	try {
		const {error, response} = await requireAdmin("ngos");
		if (error) return response;
		const {id} = await params;

		const validationResult = updateSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Invalid update"}, {status: 400});

		const result = await prisma.companyEnquiry.updateMany({where: {id}, data: {status: validationResult.data.status, adminNote: validationResult.data.adminNote || null}});
		if (result.count === 0) return NextResponse.json({error: "Enquiry not found"}, {status: 404});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
