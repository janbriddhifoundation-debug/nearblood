import crypto from "crypto";

// AES-256-GCM for secrets at rest (gateway keys, SMTP password, WhatsApp token, NGO bank account numbers).
// Server-only. Format: base64(iv).base64(authTag).base64(ciphertext)

function getKey(): Buffer {
	const raw = process.env.SETTINGS_ENCRYPTION_KEY;
	if (!raw) throw new Error("SETTINGS_ENCRYPTION_KEY is not set");

	const key = Buffer.from(raw, "base64");
	if (key.length !== 32) throw new Error("SETTINGS_ENCRYPTION_KEY must be 32 bytes, base64-encoded");
	return key;
}

export function encryptText(plainText: string): string {
	const iv = crypto.randomBytes(12);
	const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
	const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
	return [iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}

export function decryptText(payload: string): string {
	const [iv, authTag, encrypted] = payload.split(".");
	if (!iv || !authTag || !encrypted) throw new Error("Invalid encrypted value");

	const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(iv, "base64"));
	decipher.setAuthTag(Buffer.from(authTag, "base64"));
	return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64")), decipher.final()]).toString("utf8");
}

export function encryptJson(value: Record<string, string>): string {
	return encryptText(JSON.stringify(value));
}

export function decryptJson(payload: string | null | undefined): Record<string, string> {
	if (!payload) return {};
	return JSON.parse(decryptText(payload)) as Record<string, string>;
}

// Constant-time comparison for webhook signatures
export function safeEqual(a: string, b: string): boolean {
	const bufferA = Buffer.from(a);
	const bufferB = Buffer.from(b);
	return bufferA.length === bufferB.length && crypto.timingSafeEqual(bufferA, bufferB);
}
