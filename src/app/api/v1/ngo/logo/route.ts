import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getNgoLogoUrl} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";

const logoSchema = z.object({logoFilekey: z.string().min(1).nullable()});

export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (user.role !== "ngo") return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const organisation = await prisma.organisation.findFirst({where: {userId: user.id}, select: {logoFilekey: true}});
		return NextResponse.json({success: true, logoUrl: getNgoLogoUrl(organisation?.logoFilekey)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Set or remove the NGO's logo (shown on its certificates and the home page)
export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (user.role !== "ngo") return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const validationResult = logoSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Invalid logo"}, {status: 400});

		const {logoFilekey} = validationResult.data;

		if (logoFilekey) {
			const upload = await prisma.upload.findFirst({where: {filekey: logoFilekey, userId: user.id, type: "TEMP_NGO_LOGO"}, select: {id: true}});
			if (!upload) return NextResponse.json({error: "Please upload the logo again"}, {status: 400});
		}

		await prisma.organisation.updateMany({where: {userId: user.id}, data: {logoFilekey}});
		return NextResponse.json({success: true, logoUrl: getNgoLogoUrl(logoFilekey)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
