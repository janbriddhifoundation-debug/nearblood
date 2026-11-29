import {prisma} from "../../prisma/prisma";
import {DEFAULT_PLATFORM_SETTINGS, PUBLIC_SETTING_KEYS, TPlatformSettings} from "@/validationSchema/settingsSchema";

// Stored values override the defaults; unknown or missing keys fall back to DEFAULT_PLATFORM_SETTINGS.
export async function getPlatformSettings(): Promise<TPlatformSettings> {
	try {
		const rows = await prisma.platformSetting.findMany();
		const stored = Object.fromEntries(rows.filter((row) => row.key in DEFAULT_PLATFORM_SETTINGS).map((row) => [row.key, row.value]));
		return {...DEFAULT_PLATFORM_SETTINGS, ...stored} as TPlatformSettings;
	} catch (error) {
		console.error("Failed to load platform settings, using defaults:", error);
		return DEFAULT_PLATFORM_SETTINGS;
	}
}

export async function getPublicSettings() {
	const settings = await getPlatformSettings();
	return Object.fromEntries(PUBLIC_SETTING_KEYS.map((key) => [key, settings[key]])) as Pick<TPlatformSettings, (typeof PUBLIC_SETTING_KEYS)[number]>;
}

// Saves only the keys that changed; returns the list of changed keys
export async function savePlatformSettings(next: TPlatformSettings, updatedById: string): Promise<(keyof TPlatformSettings)[]> {
	const current = await getPlatformSettings();
	const changedKeys = (Object.keys(next) as (keyof TPlatformSettings)[]).filter((key) => JSON.stringify(current[key]) !== JSON.stringify(next[key]));

	await prisma.$transaction(
		changedKeys.map((key) =>
			prisma.platformSetting.upsert({
				where: {key},
				update: {value: next[key], updatedById},
				create: {key, value: next[key], updatedById},
			}),
		),
	);

	return changedKeys;
}

export function getDonationGapDays(settings: TPlatformSettings, gender?: string | null) {
	return gender === "female" ? settings.donationGapDaysFemale : settings.donationGapDaysMale;
}
