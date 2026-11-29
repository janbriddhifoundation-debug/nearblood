import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

const optInSchema = z.object({optIn: z.boolean()});

// WhatsApp consent: personal accounts on the user, NGOs on the organisation (messages go to their contact person)
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (user.role === "ngo") {
			const organisation = await prisma.organisation.findFirst({where: {userId: user.id}, select: {whatsappOptIn: true}});
			return NextResponse.json({success: true, optIn: !!organisation?.whatsappOptIn}, {status: 200});
		}

		return NextResponse.json({success: true, optIn: user.whatsappOptIn}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function PATCH(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = optInSchema.safeParse(await req.json());
		if (!validationResult.success) {
			return NextResponse.json({error: "Invalid value"}, {status: 400});
		}

		const {optIn} = validationResult.data;

		if (user.role === "ngo") {
			await prisma.organisation.updateMany({where: {userId: user.id}, data: {whatsappOptIn: optIn}});
		} else {
			await prisma.user.update({where: {id: user.id}, data: {whatsappOptIn: optIn, whatsappOptInAt: optIn ? new Date() : null}});
		}

		return NextResponse.json({success: true, optIn}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
