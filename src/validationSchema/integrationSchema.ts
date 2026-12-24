import {z} from "zod";

// Integrations configured by super admins. "config" is stored plainly; "secrets" are encrypted and never sent back to the browser.

const percent = z.number().min(0, "Can't be negative").max(10, "At most 10%");

export const razorpayConfigSchema = z.object({
	enabled: z.boolean(),
	mode: z.enum(["test", "live"]),
	keyId: z.string().trim(),
	// Charged to the payer on top of their donation (Razorpay ~2% + 18% GST = 2.36%)
	processingFeePercent: percent,
});
export const razorpaySecretsSchema = z.object({keySecret: z.string().trim().optional(), webhookSecret: z.string().trim().optional()});

export const ccavenueConfigSchema = z.object({
	enabled: z.boolean(),
	mode: z.enum(["test", "live"]),
	merchantId: z.string().trim(),
	processingFeePercent: percent,
});
export const ccavenueSecretsSchema = z.object({accessCode: z.string().trim().optional(), workingKey: z.string().trim().optional()});

export const emailConfigSchema = z.object({
	enabled: z.boolean(),
	host: z.string().trim(),
	port: z.number().int().min(1).max(65535),
	secure: z.boolean(),
	username: z.string().trim(),
	fromName: z.string().trim().min(1, "Enter a sender name"),
	fromEmail: z.string().trim().email("Enter a valid sender email"),
	replyTo: z.union([z.string().trim().email("Enter a valid reply-to email"), z.literal("")]),
});
export const emailSecretsSchema = z.object({password: z.string().optional()});

export const WHATSAPP_EVENTS = [
	{key: "donorsAssignedRequester", label: "Donors found (to requester)"},
	{key: "donorAssigned", label: "You've been called to donate (to donor)"},
	{key: "proofReminder", label: "Please upload donation proof (to requester)"},
	{key: "requestFulfilled", label: "Request fulfilled + donate link (to requester)"},
	{key: "donationReceipt", label: "Donation receipt (to requester)"},
	{key: "donationReceivedNgo", label: "Donation received (to NGO)"},
	{key: "newRequestNgo", label: "New request near you (to NGO)"},
	{key: "donorSignupNgo", label: "New donor waiting for approval (to NGO)"},
	{key: "donorApproved", label: "You're an active donor (to donor)"},
	{key: "certificateIssued", label: "Certificate ready (to donor)"},
	{key: "campReminder", label: "Camp tomorrow (to registered donors)"},
	{key: "proofRejected", label: "Donation proof rejected (to requester and NGO)"},
	{key: "donorAsk", label: "Can you donate? (to donor)"},
	{key: "loginCode", label: "Sign-in code (phone login, Authentication template)"},
] as const;

export type TWhatsappEvent = (typeof WHATSAPP_EVENTS)[number]["key"];

export const whatsappConfigSchema = z.object({
	enabled: z.boolean(),
	provider: z.literal("meta_cloud"),
	phoneNumberId: z.string().trim(),
	businessAccountId: z.string().trim(),
	apiVersion: z.string().trim().regex(/^v\d+\.\d+$/, "Like v21.0"),
	templateLanguage: z.string().trim().min(2),
	// Event -> approved template name ("" = don't send)
	templates: z.record(z.string(), z.string().trim()),
});
export const whatsappSecretsSchema = z.object({accessToken: z.string().trim().optional(), appSecret: z.string().trim().optional(), webhookVerifyToken: z.string().trim().optional()});

// Sign-in for payment-gateway reviewers (Razorpay/CCAvenue ask for a test login). Only this one email can use it.
export const reviewerConfigSchema = z.object({
	enabled: z.boolean(),
	email: z.union([z.string().trim().toLowerCase().email("Enter a valid email"), z.literal("")]),
});
export const reviewerSecretsSchema = z.object({password: z.string().min(10, "Use at least 10 characters").optional()});

export const INTEGRATIONS = {
	razorpay: {
		config: razorpayConfigSchema,
		secrets: razorpaySecretsSchema,
		defaults: {enabled: false, mode: "test", keyId: "", processingFeePercent: 2.36},
	},
	ccavenue: {
		config: ccavenueConfigSchema,
		secrets: ccavenueSecretsSchema,
		defaults: {enabled: false, mode: "test", merchantId: "", processingFeePercent: 2.36},
	},
	email: {
		config: emailConfigSchema,
		secrets: emailSecretsSchema,
		defaults: {enabled: false, host: "", port: 587, secure: false, username: "", fromName: "NearBlood", fromEmail: "noreply@nearblood.com", replyTo: ""},
	},
	reviewer: {
		config: reviewerConfigSchema,
		secrets: reviewerSecretsSchema,
		defaults: {enabled: false, email: ""},
	},
	whatsapp: {
		config: whatsappConfigSchema,
		secrets: whatsappSecretsSchema,
		defaults: {enabled: false, provider: "meta_cloud", phoneNumberId: "", businessAccountId: "", apiVersion: "v21.0", templateLanguage: "en", templates: Object.fromEntries(WHATSAPP_EVENTS.map((event) => [event.key, ""]))},
	},
} as const;

export type TIntegrationKey = keyof typeof INTEGRATIONS;
export type TRazorpayConfig = z.infer<typeof razorpayConfigSchema>;
export type TCcavenueConfig = z.infer<typeof ccavenueConfigSchema>;
export type TEmailConfig = z.infer<typeof emailConfigSchema>;
export type TWhatsappConfig = z.infer<typeof whatsappConfigSchema>;
export type TReviewerConfig = z.infer<typeof reviewerConfigSchema>;

export function isIntegrationKey(key: string): key is TIntegrationKey {
	return key in INTEGRATIONS;
}
