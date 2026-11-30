import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import {decryptJson, encryptJson} from "@/utils/encryption";
import {INTEGRATIONS, TCcavenueConfig, TEmailConfig, TIntegrationKey, TRazorpayConfig, TReviewerConfig, TWhatsappConfig} from "@/validationSchema/integrationSchema";

type TConfigByKey = {razorpay: TRazorpayConfig; ccavenue: TCcavenueConfig; email: TEmailConfig; whatsapp: TWhatsappConfig; reviewer: TReviewerConfig};

// Server-only: config plus decrypted secrets. Missing rows fall back to defaults (disabled).
export async function getIntegration<K extends TIntegrationKey>(key: K): Promise<{config: TConfigByKey[K]; secrets: Record<string, string>}> {
	const row = await prisma.integrationSetting.findUnique({where: {key}});
	const defaults = INTEGRATIONS[key].defaults as unknown as TConfigByKey[K];
	return {
		config: {...defaults, ...((row?.config as object) ?? {})} as TConfigByKey[K],
		secrets: decryptJson(row?.secrets),
	};
}

// For the admin screen: config, and only WHICH secrets are set - never their values
export async function getIntegrationForAdmin(key: TIntegrationKey) {
	const {config, secrets} = await getIntegration(key);
	const secretKeys = Object.keys(INTEGRATIONS[key].secrets.shape);
	return {config, secretsSet: Object.fromEntries(secretKeys.map((secretKey) => [secretKey, !!secrets[secretKey]]))};
}

// Blank secret fields keep the stored value; "__clear__" removes it
export async function saveIntegration(key: TIntegrationKey, config: object, newSecrets: Record<string, string | undefined>, updatedById: string) {
	const {secrets: current} = await getIntegration(key);
	const merged = {...current};

	for (const [secretKey, value] of Object.entries(newSecrets)) {
		if (value === "__clear__") delete merged[secretKey];
		else if (value) merged[secretKey] = value;
	}

	const data = {config: config as Prisma.InputJsonValue, secrets: Object.keys(merged).length ? encryptJson(merged) : null, updatedById};
	await prisma.integrationSetting.upsert({where: {key}, update: data, create: {key, ...data}});
}
