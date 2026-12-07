import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {verifyLoginCode} from "@/services/phoneLoginService";
import {safeEqual} from "@/utils/encryption";

const bodySchema = z.object({phone: z.string().trim().min(10).max(16), code: z.string().trim(), name: z.string().trim().max(80).optional()});

// Phone login step 2, called by the NextAuth "phone" Credentials provider (src/auth.ts).
// Server-to-server only: needs AUTH_SECRET in x-internal-secret.
export async function POST(req: NextRequest) {
	const secret = process.env.AUTH_SECRET;
	if (!secret || !safeEqual(req.headers.get("x-internal-secret") ?? "", secret)) {
		return NextResponse.json({error: "Not found"}, {status: 404});
	}

	const parsed = bodySchema.safeParse(await req.json().catch(() => null));
	if (!parsed.success) return NextResponse.json({error: "Enter the 6-digit code"}, {status: 400});

	const result = await verifyLoginCode(parsed.data.phone, parsed.data.code, parsed.data.name);
	if (!result.ok) return NextResponse.json({error: result.error}, {status: result.status});
	return NextResponse.json({user: result.user});
}
