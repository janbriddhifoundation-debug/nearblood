import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {requireAdmin} from "@/services/userService";
import {emailTest} from "@/services/messaging/emails";
import {getErrorMessage} from "@/utils/getErrorMessage";

const testSchema = z.object({to: z.string().trim().email("Enter a valid email")});

// Sends a branded test email using the saved SMTP settings
export async function POST(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("settings");
		if (error) return response;

		const validationResult = testSchema.safeParse(await req.json());
		if (!validationResult.success) {
			return NextResponse.json({error: validationResult.error.errors[0]?.message ?? "Invalid email"}, {status: 400});
		}

		await emailTest(validationResult.data.to);
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
