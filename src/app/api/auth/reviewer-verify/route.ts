import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {verifyReviewerLogin} from "@/services/reviewerService";
import {safeEqual} from "@/utils/encryption";

const bodySchema = z.object({email: z.string().trim().email(), password: z.string().min(1).max(200)});

// Failed attempts per email, to slow down guessing (single server, so memory is enough)
const failures = new Map<string, {count: number; until: number}>();
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

// Called by the NextAuth Credentials provider (src/auth.ts). Server-to-server only: needs AUTH_SECRET in x-internal-secret.
export async function POST(request: NextRequest) {
	const secret = process.env.AUTH_SECRET;
	if (!secret || !safeEqual(request.headers.get("x-internal-secret") ?? "", secret)) {
		return NextResponse.json({error: "Not found"}, {status: 404});
	}

	const parsed = bodySchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) return NextResponse.json({error: "Invalid sign-in"}, {status: 400});

	const key = parsed.data.email.toLowerCase();
	const record = failures.get(key);
	if (record && record.count >= MAX_FAILURES && record.until > Date.now()) {
		return NextResponse.json({error: "Too many attempts. Try again in 15 minutes."}, {status: 429});
	}

	const user = await verifyReviewerLogin(parsed.data.email, parsed.data.password);
	if (!user) {
		const next = record && record.until > Date.now() ? record.count + 1 : 1;
		failures.set(key, {count: next, until: Date.now() + LOCK_MS});
		await new Promise((resolve) => setTimeout(resolve, 800));
		return NextResponse.json({error: "Invalid sign-in"}, {status: 401});
	}

	failures.delete(key);
	return NextResponse.json({user: {id: user.id, email: user.email, name: user.name}});
}
