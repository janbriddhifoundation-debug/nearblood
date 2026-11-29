import crypto from "crypto";
import {getIntegration} from "@/services/integrationService";

// CCAvenue non-seamless checkout: the browser posts an encrypted request to CCAvenue, which posts an encrypted
// response back to /api/v1/payments/ccavenue/response. Encryption is AES-128-CBC with key = MD5(working key)
// and a fixed IV of bytes 0x00..0x0f, hex encoded (CCAvenue's documented scheme).

const IV = Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

function getAesKey(workingKey: string) {
	return crypto.createHash("md5").update(workingKey).digest();
}

export function ccavenueEncrypt(plainText: string, workingKey: string) {
	const cipher = crypto.createCipheriv("aes-128-cbc", getAesKey(workingKey), IV);
	return cipher.update(plainText, "utf8", "hex") + cipher.final("hex");
}

export function ccavenueDecrypt(encrypted: string, workingKey: string) {
	const decipher = crypto.createDecipheriv("aes-128-cbc", getAesKey(workingKey), IV);
	return decipher.update(encrypted, "hex", "utf8") + decipher.final("utf8");
}

export async function getCcavenue() {
	const {config, secrets} = await getIntegration("ccavenue");
	const ready = config.enabled && !!config.merchantId && !!secrets.accessCode && !!secrets.workingKey;
	const host = config.mode === "live" ? "https://secure.ccavenue.com" : "https://test.ccavenue.com";
	return {config, accessCode: secrets.accessCode ?? "", workingKey: secrets.workingKey ?? "", ready, formUrl: `${host}/transaction/transaction.do?command=initiateTransaction`};
}

type TCcavenueRequest = {
	orderId: string;
	amountRupees: string;
	redirectUrl: string;
	cancelUrl: string;
	billingName?: string | null;
	billingEmail?: string | null;
	billingTel?: string | null;
	donationId: string;
};

// What the browser needs to post to CCAvenue
export async function buildCcavenueRequest(request: TCcavenueRequest) {
	const {config, accessCode, workingKey, ready, formUrl} = await getCcavenue();
	if (!ready) throw new Error("CCAvenue is not configured");

	const params = new URLSearchParams({
		merchant_id: config.merchantId,
		order_id: request.orderId,
		currency: "INR",
		amount: request.amountRupees,
		redirect_url: request.redirectUrl,
		cancel_url: request.cancelUrl,
		language: "EN",
		billing_name: request.billingName ?? "",
		billing_email: request.billingEmail ?? "",
		billing_tel: request.billingTel ?? "",
		billing_country: "India",
		merchant_param1: request.donationId,
	});

	return {formUrl, accessCode, encRequest: ccavenueEncrypt(params.toString(), workingKey)};
}

// Decrypts CCAvenue's response into a plain object (order_status, order_id, tracking_id, amount, failure_message, ...)
export async function parseCcavenueResponse(encResp: string) {
	const {workingKey} = await getCcavenue();
	if (!workingKey) throw new Error("CCAvenue is not configured");
	return Object.fromEntries(new URLSearchParams(ccavenueDecrypt(encResp, workingKey)));
}
