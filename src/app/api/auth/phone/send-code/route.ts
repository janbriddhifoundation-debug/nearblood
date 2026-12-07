import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {sendLoginCode} from "@/services/phoneLoginService";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

const bodySchema = z.object({phone: z.string().trim().min(10).max(16)});

// Phone login step 1: send a 6-digit code on WhatsApp
export async function POST(req: NextRequest) {
	try {
		const parsed = bodySchema.safeParse(await req.json().catch(() => null));
		if (!parsed.success) return NextResponse.json({error: "Enter a valid 10-digit mobile number"}, {status: 400});
		if (!rateLimit(`login-code:${clientIp(req.headers)}`, 10, 60 * 60 * 1000)) {
			return NextResponse.json({error: "Too many sign-in attempts from this network. Try again later."}, {status: 429});
		}

		const result = await sendLoginCode(parsed.data.phone);
		if (!result.ok) return NextResponse.json({error: result.error}, {status: result.status});
		return NextResponse.json({success: true, isNewUser: result.isNewUser}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
