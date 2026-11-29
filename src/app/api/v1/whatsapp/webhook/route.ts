import crypto from "crypto";
import {NextRequest, NextResponse} from "next/server";
import {MessageStatus} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {getIntegration} from "@/services/integrationService";
import {logAudit} from "@/services/auditService";
import {safeEqual} from "@/utils/encryption";

const STATUS_MAP: Record<string, MessageStatus> = {sent: "SENT", delivered: "DELIVERED", read: "READ", failed: "FAILED"};
const OPT_OUT_WORDS = ["stop", "unsubscribe", "stop all"];

// Meta calls GET once to verify the callback URL
export async function GET(req: NextRequest) {
	const searchParams = req.nextUrl.searchParams;
	const {secrets} = await getIntegration("whatsapp");

	if (searchParams.get("hub.mode") === "subscribe" && secrets.webhookVerifyToken && searchParams.get("hub.verify_token") === secrets.webhookVerifyToken) {
		return new Response(searchParams.get("hub.challenge") ?? "", {status: 200});
	}
	return NextResponse.json({error: "Verification failed"}, {status: 403});
}

// Delivery status updates and incoming replies. Signed with the app secret.
export async function POST(req: NextRequest) {
	const rawBody = await req.text();
	const {secrets} = await getIntegration("whatsapp");
	const signature = req.headers.get("x-hub-signature-256") ?? "";
	const expected = secrets.appSecret ? `sha256=${crypto.createHmac("sha256", secrets.appSecret).update(rawBody).digest("hex")}` : "";

	if (!expected || !safeEqual(expected, signature)) {
		return NextResponse.json({error: "Invalid signature"}, {status: 401});
	}

	try {
		const payload = JSON.parse(rawBody);

		for (const entry of payload?.entry ?? []) {
			for (const change of entry?.changes ?? []) {
				const value = change?.value ?? {};

				for (const status of value.statuses ?? []) {
					const mapped = STATUS_MAP[status.status];
					if (!mapped || !status.id) continue;
					await prisma.messageLog.updateMany({
						where: {providerMessageId: status.id},
						data: {status: mapped, ...(mapped === "FAILED" ? {error: String(status.errors?.[0]?.title ?? status.errors?.[0]?.message ?? "Delivery failed").slice(0, 500)} : {})},
					});
				}

				// "STOP" replies: stop all WhatsApp messages to that number
				for (const message of value.messages ?? []) {
					const text = String(message?.text?.body ?? "").trim().toLowerCase();
					if (!OPT_OUT_WORDS.includes(text) || !message.from) continue;
					await optOutNumber(String(message.from));
				}
			}
		}

		return NextResponse.json({received: true}, {status: 200});
	} catch (error) {
		console.error("WhatsApp webhook error:", error);
		return NextResponse.json({received: true}, {status: 200});
	}
}

// Matches the 10-digit number on donor profiles, request contacts and NGO contacts
async function optOutNumber(waNumber: string) {
	const local = waNumber.replace(/\D/g, "").slice(-10);
	if (local.length !== 10) return;
	const variants = [local, `91${local}`, `+91${local}`, `0${local}`];

	const [donorUsers, requesterUsers, organisations] = await Promise.all([
		prisma.donor.findMany({where: {phone: {in: variants}, userId: {not: null}}, select: {userId: true}}),
		prisma.request.findMany({where: {contact: {in: variants}}, select: {userId: true}, distinct: ["userId"]}),
		prisma.organisationContact.findMany({where: {phone: {in: variants}}, select: {organisationId: true}}),
	]);

	const userIds = [...new Set([...donorUsers.map((row) => row.userId!), ...requesterUsers.map((row) => row.userId)])];
	await Promise.all([
		userIds.length ? prisma.user.updateMany({where: {id: {in: userIds}}, data: {whatsappOptIn: false}}) : null,
		organisations.length ? prisma.organisation.updateMany({where: {id: {in: organisations.map((row) => row.organisationId)}}, data: {whatsappOptIn: false}}) : null,
	]);

	await logAudit(null, {action: "WHATSAPP_OPT_OUT", entityType: "WhatsApp", summary: `Number ending ${local.slice(-4)} replied STOP: ${userIds.length} account(s), ${organisations.length} NGO(s) opted out`});
}
