import crypto from "crypto";
import {getIntegration} from "@/services/integrationService";
import {safeEqual} from "@/utils/encryption";

// Razorpay Orders API + signature checks. No SDK: plain REST with basic auth.
// Docs: https://razorpay.com/docs/payments/server-integration/nodejs/

export async function getRazorpay() {
	const {config, secrets} = await getIntegration("razorpay");
	const ready = config.enabled && !!config.keyId && !!secrets.keySecret;
	return {config, keySecret: secrets.keySecret ?? "", webhookSecret: secrets.webhookSecret ?? "", ready};
}

export async function createRazorpayOrder({amountPaise, receipt, notes}: {amountPaise: number; receipt: string; notes: Record<string, string>}) {
	const {config, keySecret, ready} = await getRazorpay();
	if (!ready) throw new Error("Razorpay is not configured");

	const response = await fetch("https://api.razorpay.com/v1/orders", {
		method: "POST",
		headers: {"Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${config.keyId}:${keySecret}`).toString("base64")}`},
		body: JSON.stringify({amount: amountPaise, currency: "INR", receipt, notes}),
	});

	const data = await response.json();
	if (!response.ok) throw new Error(data?.error?.description ?? "Could not start the payment");

	return {orderId: data.id as string, keyId: config.keyId};
}

// Checkout returns order_id|payment_id signed with the key secret
export function isValidCheckoutSignature({orderId, paymentId, signature, keySecret}: {orderId: string; paymentId: string; signature: string; keySecret: string}) {
	const expected = crypto.createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
	return safeEqual(expected, signature);
}

// Webhooks are signed over the raw body with the webhook secret
export function isValidWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
	if (!webhookSecret || !signature) return false;
	const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
	return safeEqual(expected, signature);
}

export async function refundRazorpayPayment(paymentId: string, amountPaise: number) {
	const {config, keySecret, ready} = await getRazorpay();
	if (!ready) throw new Error("Razorpay is not configured");

	const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/refund`, {
		method: "POST",
		headers: {"Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${config.keyId}:${keySecret}`).toString("base64")}`},
		body: JSON.stringify({amount: amountPaise, speed: "normal"}),
	});

	const data = await response.json();
	if (!response.ok) throw new Error(data?.error?.description ?? "Refund failed");
	return {refundId: data.id as string};
}
