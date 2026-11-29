import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {eventFeatureSchema} from "@/validationSchema/adminSchema";

type RouteParams = {params: Promise<{id: string}>};

// Feature a camp on the public home page (or stop featuring it)
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("events");
		if (error) return response;

		const validationResult = eventFeatureSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const event = await prisma.ngoEvent.findUnique({where: {id}, select: {id: true, eventName: true}});

		if (!event) {
			return NextResponse.json({error: "Camp not found"}, {status: 404});
		}

		const {isFeatured} = validationResult.data;
		await prisma.ngoEvent.update({where: {id}, data: {isFeatured}});
		await logAudit(user, {action: isFeatured ? "CAMP_FEATURED" : "CAMP_UNFEATURED", entityType: "NgoEvent", entityId: id, summary: `${isFeatured ? "Featured" : "Stopped featuring"} ${event.eventName}`});

		return NextResponse.json({success: true, isFeatured}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
