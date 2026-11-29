import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {testimonialSchema} from "@/validationSchema/siteContentSchema";

type RouteParams = {params: Promise<{id: string}>};

export async function PUT(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("content");
		if (error) return response;

		const validationResult = testimonialSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const result = await prisma.testimonial.updateMany({where: {id}, data: validationResult.data});
		if (!result.count) return NextResponse.json({error: "Not found"}, {status: 404});

		await logAudit(user, {action: "SITE_CONTENT_UPDATED", entityType: "Testimonial", entityId: id, summary: `Updated testimonial "${validationResult.data.name}"`});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function DELETE(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("content");
		if (error) return response;

		const {id} = await params;
		const row = await prisma.testimonial.findUnique({where: {id}, select: {name: true}});
		if (!row) return NextResponse.json({error: "Not found"}, {status: 404});

		await prisma.testimonial.delete({where: {id}});
		await logAudit(user, {action: "SITE_CONTENT_REMOVED", entityType: "Testimonial", entityId: id, summary: `Removed testimonial "${row.name}"`});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
