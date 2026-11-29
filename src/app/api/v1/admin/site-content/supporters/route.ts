import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getSiteImageUrl} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {supporterSchema} from "@/validationSchema/siteContentSchema";

// Admin → Site content: supporters
export async function GET() {
	try {
		const {error, response} = await requireAdmin("content");
		if (error) return response;

		const rows = await prisma.siteSupporter.findMany({orderBy: [{sortOrder: "asc"}, {createdAt: "asc"}]});
		return NextResponse.json({success: true, data: rows.map((row) => ({...row, imageUrl: getSiteImageUrl(row.logoFilekey)}))}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await requireAdmin("content");
		if (error) return response;

		const validationResult = supporterSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const row = await prisma.siteSupporter.create({data: validationResult.data});
		await logAudit(user, {action: "SITE_CONTENT_ADDED", entityType: "SiteSupporter", entityId: row.id, summary: `Added supporter "${validationResult.data.name}"`});
		return NextResponse.json({success: true, data: row}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
