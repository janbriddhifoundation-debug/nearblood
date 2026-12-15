import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {requireRole} from "@/services/userService";
import {getCompanyLogoUrl} from "@/data/Company";
import {getErrorMessage} from "@/utils/getErrorMessage";

const logoSchema = z.object({logoFilekey: z.string().min(1).nullable()});

export async function GET() {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		const company = await prisma.company.findUnique({where: {userId: user.id}, select: {logoFilekey: true}});
		return NextResponse.json({success: true, logoUrl: getCompanyLogoUrl(company?.logoFilekey)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Set or remove the company logo (shown on employees' donation certificates)
export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;

		const validationResult = logoSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Invalid logo"}, {status: 400});
		const {logoFilekey} = validationResult.data;

		if (logoFilekey) {
			const upload = await prisma.upload.findFirst({where: {filekey: logoFilekey, userId: user.id, type: "TEMP_COMPANY_LOGO"}, select: {id: true}});
			if (!upload) return NextResponse.json({error: "Please upload the logo again"}, {status: 400});
		}

		await prisma.company.updateMany({where: {userId: user.id}, data: {logoFilekey}});
		return NextResponse.json({success: true, logoUrl: getCompanyLogoUrl(logoFilekey)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
