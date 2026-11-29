import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {requireAdmin} from "@/services/userService";
import {sendWhatsapp, toWhatsappNumber} from "@/services/messaging/whatsappService";
import {getErrorMessage} from "@/utils/getErrorMessage";

const testSchema = z.object({to: z.string().trim().refine((value) => !!toWhatsappNumber(value), "Enter a valid Indian mobile number")});

// Sends Meta's pre-approved "hello_world" template (available on every new WhatsApp Business account)
export async function POST(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("settings");
		if (error) return response;

		const validationResult = testSchema.safeParse(await req.json());
		if (!validationResult.success) {
			return NextResponse.json({error: validationResult.error.errors[0]?.message ?? "Invalid number"}, {status: 400});
		}

		await sendWhatsapp({to: validationResult.data.to, event: "test", params: [], templateOverride: "hello_world", languageOverride: "en_US", relatedType: "Test"}, {throwOnError: true});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
