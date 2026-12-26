import {prisma} from "../../../prisma/prisma";
import {getIntegration} from "@/services/integrationService";
import type {TWhatsappEvent} from "@/validationSchema/integrationSchema";

// Meta WhatsApp Cloud API. Business-initiated messages must use a template approved in WhatsApp Manager;
// which template each event uses is set in admin Settings → WhatsApp. Parameter order per event: doc/WHATSAPP_TEMPLATES.md

// Indian 10-digit numbers (optionally with +91/91/0) -> "91XXXXXXXXXX"; anything else is rejected
export function toWhatsappNumber(phone: string | null | undefined) {
	const digits = (phone ?? "").replace(/\D/g, "");
	const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
	return /^[6-9]\d{9}$/.test(local) ? `91${local}` : null;
}

type TSendWhatsappInput = {
	to: string | null | undefined;
	event: TWhatsappEvent | "test";
	// Body variables {{1}}, {{2}}, ... in order
	params: string[];
	// For templates with a dynamic URL button like https://nearblood.com/{{1}}
	buttonUrlSuffix?: string;
	relatedType?: string;
	relatedId?: string;
	// Blood request it is about, and who it is for (User.id, Organisation.id or Donor.id)
	requestId?: string;
	recipientId?: string;
	// Why this person must not be messaged (e.g. no consent): logged as skipped, nothing is sent
	skipReason?: string;
	// Test sends name the template directly
	templateOverride?: string;
	languageOverride?: string;
};

export async function sendWhatsapp({to, event, params, buttonUrlSuffix, relatedType, relatedId, requestId, recipientId, skipReason, templateOverride, languageOverride}: TSendWhatsappInput, options: {throwOnError?: boolean} = {}): Promise<boolean> {
	const {config, secrets} = await getIntegration("whatsapp");

	// Switched off entirely: nothing to send or log
	if (!config.enabled) {
		if (options.throwOnError) throw new Error("WhatsApp is switched off in Settings");
		return false;
	}

	const template = templateOverride ?? (event === "test" ? "" : config.templates[event]);
	const number = toWhatsappNumber(to);
	const log = (status: "SENT" | "FAILED" | "SKIPPED", extra: {providerMessageId?: string; error?: string} = {}) =>
		prisma.messageLog.create({data: {channel: "WHATSAPP", to: number ?? String(to ?? ""), template: template || event, status, relatedType, relatedId, requestId, recipientId, ...extra}}).catch((error) => console.error("MessageLog write failed:", error));

	try {
		if (!template) return false;
		if (skipReason) {
			await log("SKIPPED", {error: skipReason});
			return false;
		}
		if (!number) {
			await log("SKIPPED", {error: "No valid Indian mobile number"});
			return false;
		}
		if (!config.phoneNumberId || !secrets.accessToken) {
			await log("SKIPPED", {error: "WhatsApp is not fully configured"});
			if (options.throwOnError) throw new Error("Enter the phone number ID and access token first");
			return false;
		}

		const components: Record<string, unknown>[] = [];
		if (params.length) components.push({type: "body", parameters: params.map((text) => ({type: "text", text: String(text ?? "-").slice(0, 1000) || "-"}))});
		if (buttonUrlSuffix) components.push({type: "button", sub_type: "url", index: "0", parameters: [{type: "text", text: buttonUrlSuffix}]});

		const response = await fetch(`https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`, {
			method: "POST",
			headers: {"Content-Type": "application/json", Authorization: `Bearer ${secrets.accessToken}`},
			body: JSON.stringify({messaging_product: "whatsapp", to: number, type: "template", template: {name: template, language: {code: languageOverride ?? config.templateLanguage}, ...(components.length ? {components} : {})}}),
		});

		const data = await response.json();
		if (!response.ok) throw new Error(data?.error?.error_data?.details ?? data?.error?.message ?? `WhatsApp API error ${response.status}`);

		await log("SENT", {providerMessageId: data?.messages?.[0]?.id});
		return true;
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`WhatsApp "${template}" to ${number} failed:`, message);
		await log("FAILED", {error: message.slice(0, 500)});
		if (options.throwOnError) throw error;
		return false;
	}
}
