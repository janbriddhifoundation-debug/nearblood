import {createHmac, randomInt} from "crypto";
import dayjs from "dayjs";
import {prisma} from "../../prisma/prisma";
import {sendWhatsapp, toWhatsappNumber} from "@/services/messaging/whatsappService";
import {getPlatformSettings} from "@/services/settingsService";
import {safeEqual} from "@/utils/encryption";
import {LOGIN_CODE_MAX_ATTEMPTS, LOGIN_CODE_MAX_SENDS, LOGIN_CODE_RESEND_SECONDS, LOGIN_CODE_SEND_WINDOW_MINUTES, LOGIN_CODE_TTL_MINUTES, phonePlaceholderEmail} from "@/data/PhoneLogin";

// WhatsApp phone login: a 6-digit code is sent with the "loginCode" WhatsApp template (Meta Authentication category)
// and checked here. Only a hash of each code is stored. Off until admin Settings → "Phone login" is switched on.

const hashCode = (phone: string, code: string) =>
	createHmac("sha256", process.env.AUTH_SECRET ?? "nearblood")
		.update(`${phone}:${code}`)
		.digest("hex");

type TSendResult = {ok: true; phone: string; isNewUser: boolean} | {ok: false; status: number; error: string};

export async function sendLoginCode(rawPhone: string): Promise<TSendResult> {
	const {phoneLoginEnabled} = await getPlatformSettings();
	if (!phoneLoginEnabled) return {ok: false, status: 403, error: "Phone sign-in isn't available yet. Please continue with Google."};

	const phone = toWhatsappNumber(rawPhone);
	if (!phone) return {ok: false, status: 400, error: "Enter a valid 10-digit Indian mobile number"};

	const recent = await prisma.loginCode.findMany({
		where: {phone, createdAt: {gte: dayjs().subtract(LOGIN_CODE_SEND_WINDOW_MINUTES, "minute").toDate()}},
		orderBy: {createdAt: "desc"},
		select: {createdAt: true},
	});
	if (recent[0] && dayjs().diff(recent[0].createdAt, "second") < LOGIN_CODE_RESEND_SECONDS) {
		return {ok: false, status: 429, error: `Please wait ${LOGIN_CODE_RESEND_SECONDS} seconds before asking for another code`};
	}
	if (recent.length >= LOGIN_CODE_MAX_SENDS) {
		return {ok: false, status: 429, error: `Too many codes for this number. Try again in ${LOGIN_CODE_SEND_WINDOW_MINUTES} minutes.`};
	}

	const code = String(randomInt(0, 1000000)).padStart(6, "0");
	const loginCode = await prisma.loginCode.create({data: {phone, codeHash: hashCode(phone, code), expiresAt: dayjs().add(LOGIN_CODE_TTL_MINUTES, "minute").toDate()}, select: {id: true}});

	try {
		// Authentication templates take the code as the body variable and as the copy-code button value
		const sent = await sendWhatsapp({to: phone, event: "loginCode", params: [code], buttonUrlSuffix: code, relatedType: "LoginCode", relatedId: loginCode.id}, {throwOnError: true});
		if (!sent) throw new Error("WhatsApp sign-in template is not set");
	} catch (error) {
		console.error("Login code send failed:", error);
		await prisma.loginCode.delete({where: {id: loginCode.id}}).catch(() => undefined);
		return {ok: false, status: 502, error: "We couldn't send the code on WhatsApp. Please try again or continue with Google."};
	}

	const existing = await prisma.user.count({where: {phone}});
	return {ok: true, phone, isNewUser: existing === 0};
}

type TVerifyResult = {ok: true; user: {id: string; email: string; name: string | null}} | {ok: false; status: number; error: string};

export async function verifyLoginCode(rawPhone: string, code: string, name?: string): Promise<TVerifyResult> {
	const {phoneLoginEnabled} = await getPlatformSettings();
	if (!phoneLoginEnabled) return {ok: false, status: 403, error: "Phone sign-in isn't available"};

	const phone = toWhatsappNumber(rawPhone);
	if (!phone || !/^\d{6}$/.test(code)) return {ok: false, status: 400, error: "Enter the 6-digit code"};

	const latest = await prisma.loginCode.findFirst({where: {phone, usedAt: null}, orderBy: {createdAt: "desc"}});
	if (!latest || latest.expiresAt < new Date() || latest.attempts >= LOGIN_CODE_MAX_ATTEMPTS) {
		return {ok: false, status: 401, error: "This code has expired. Ask for a new one."};
	}

	if (!safeEqual(latest.codeHash, hashCode(phone, code))) {
		await prisma.loginCode.update({where: {id: latest.id}, data: {attempts: {increment: 1}}});
		return {ok: false, status: 401, error: "Wrong code. Check the WhatsApp message and try again."};
	}

	await prisma.loginCode.update({where: {id: latest.id}, data: {usedAt: new Date()}});

	const existing = await prisma.user.findUnique({where: {phone}, select: {id: true, email: true, name: true, status: true}});
	if (existing) {
		if (existing.status === "suspended") return {ok: false, status: 403, error: "This account is suspended. Please contact support."};
		await prisma.user.update({where: {id: existing.id}, data: {phoneVerifiedAt: new Date()}});
		return {ok: true, user: {id: existing.id, email: existing.email, name: existing.name}};
	}

	// New person: account without a role yet; they pick one after signing in, like Google sign-ups
	const created = await prisma.user.create({
		data: {email: phonePlaceholderEmail(phone), phone, phoneVerifiedAt: new Date(), name: name?.trim().slice(0, 80) || null},
		select: {id: true, email: true, name: true},
	});
	return {ok: true, user: created};
}
