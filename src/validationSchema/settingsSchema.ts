import {z} from "zod";

export const platformSettingsSchema = z.object({
	requestsEnabled: z.boolean(),
	nearbyNgoRadiusKm: z.number().int().min(1, "At least 1 km").max(200, "At most 200 km"),
	requestRadiusKm: z.number().int().min(1, "At least 1 km").max(200, "At most 200 km"),
	donationGapDaysMale: z.number().int().min(56, "At least 56 days").max(365, "At most 365 days"),
	donationGapDaysFemale: z.number().int().min(56, "At least 56 days").max(365, "At most 365 days"),
	certificateSignatoryName: z.string().trim().min(2, "Enter the signatory's name").max(80),
	certificateSignatoryTitle: z.string().trim().min(2, "Enter the signatory's title").max(80),
	certificateOrganisationLine: z.string().trim().min(2, "Enter the organisation line").max(80),
	supportEmail: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]),
	supportPhone: z.string().trim().max(20),
});

export type TPlatformSettings = z.infer<typeof platformSettingsSchema>;

export const DEFAULT_PLATFORM_SETTINGS: TPlatformSettings = {
	requestsEnabled: false,
	nearbyNgoRadiusKm: 25,
	requestRadiusKm: 10,
	donationGapDaysMale: 90,
	donationGapDaysFemale: 120,
	certificateSignatoryName: "Anupam Kakati",
	certificateSignatoryTitle: "Director",
	certificateOrganisationLine: "NEAR BLOOD",
	supportEmail: "",
	supportPhone: "",
};

// Settings anyone (including signed-out visitors) may read
export const PUBLIC_SETTING_KEYS = ["requestsEnabled", "nearbyNgoRadiusKm", "certificateSignatoryName", "certificateSignatoryTitle", "certificateOrganisationLine", "supportEmail", "supportPhone"] as const;
