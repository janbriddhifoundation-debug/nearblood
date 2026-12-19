import nodemailer from "nodemailer";
import {prisma} from "../../../prisma/prisma";
import {getIntegration} from "@/services/integrationService";
import {getPlatformSettings} from "@/services/settingsService";
import {htmlToText, renderEmailLayout} from "@/services/messaging/emailLayout";
import {isPlaceholderEmail} from "@/data/PhoneLogin";

type TSendEmailInput = {
	to: string | null | undefined;
	template: string;
	subject: string;
	heading: string;
	bodyHtml: string;
	preheader?: string;
	relatedType?: string;
	relatedId?: string;
	// Replies go here instead of the configured reply-to (e.g. the visitor who used the contact form)
	replyTo?: string;
};

// Sends one branded email over the configured SMTP server and records it in MessageLog.
// Never throws: email is a side effect of other actions. Returns whether it was sent.
export async function sendEmail({to, template, subject, heading, bodyHtml, preheader, relatedType, relatedId, replyTo}: TSendEmailInput, options: {throwOnError?: boolean} = {}): Promise<boolean> {
	if (!to) return false;
	// Phone-login accounts have a placeholder address that can't receive mail
	if (isPlaceholderEmail(to)) return false;

	const log = (status: "SENT" | "FAILED" | "SKIPPED", extra: {providerMessageId?: string; error?: string} = {}) =>
		prisma.messageLog.create({data: {channel: "EMAIL", to, template, subject, status, relatedType, relatedId, ...extra}}).catch((error) => console.error("MessageLog write failed:", error));

	try {
		const [{config, secrets}, settings] = await Promise.all([getIntegration("email"), getPlatformSettings()]);

		if (!config.enabled || !config.host || !config.username || !secrets.password) {
			await log("SKIPPED", {error: "Email is not configured"});
			if (options.throwOnError) throw new Error("Email is not configured. Fill in and save the SMTP settings first.");
			return false;
		}

		const transporter = nodemailer.createTransport({
			host: config.host,
			port: config.port,
			secure: config.secure,
			auth: {user: config.username, pass: secrets.password},
		});

		const html = renderEmailLayout({heading, bodyHtml, preheader, supportEmail: settings.supportEmail || undefined});

		const info = await transporter.sendMail({
			from: {name: config.fromName, address: config.fromEmail},
			to,
			replyTo: replyTo || config.replyTo || undefined,
			subject,
			html,
			text: htmlToText(html),
		});

		await log("SENT", {providerMessageId: info.messageId});
		return true;
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Email "${template}" to ${to} failed:`, message);
		await log("FAILED", {error: message.slice(0, 500)});
		if (options.throwOnError) throw error;
		return false;
	}
}
