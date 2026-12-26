import {z} from "zod";

// "a@x.com, b@y.com" -> list
export const parseEmailList = (value: string) => value.split(/[\s,;]+/).filter(Boolean);

export const platformSettingsSchema = z.object({
	requestsEnabled: z.boolean(),
	// Emails for new, closed and expired requests go here, separated by commas ("" = every staff member who handles requests)
	requestAlertEmails: z
		.string()
		.trim()
		.max(500)
		.refine((value) => parseEmailList(value).every((email) => z.string().email().safeParse(email).success), "Enter valid emails, separated by commas"),
	// A request is marked for the team when no NGO has opened it after this long
	ngoResponseMinutes: z.number().int().min(5, "At least 5 minutes").max(1440, "At most 1440 minutes (a day)"),
	// "Continue with WhatsApp" sign-in (one-time code on WhatsApp). Needs the WhatsApp login-code template approved first.
	phoneLoginEnabled: z.boolean(),
	nearbyNgoRadiusKm: z.number().int().min(1, "At least 1 km").max(200, "At most 200 km"),
	requestRadiusKm: z.number().int().min(1, "At least 1 km").max(200, "At most 200 km"),
	donationGapDaysMale: z.number().int().min(56, "At least 56 days").max(365, "At most 365 days"),
	donationGapDaysFemale: z.number().int().min(56, "At least 56 days").max(365, "At most 365 days"),
	certificateSignatoryName: z.string().trim().min(2, "Enter the signatory's name").max(80),
	certificateSignatoryTitle: z.string().trim().min(2, "Enter the signatory's title").max(80),
	certificateOrganisationLine: z.string().trim().min(2, "Enter the organisation line").max(80),
	supportEmail: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]),
	supportPhone: z.string().trim().max(20),
	// Donations to NGOs: NearBlood keeps this % of what the requester chose to give (agreed in the NGO terms, not shown to payers)
	platformFeePercent: z.number().min(0, "Can't be negative").max(30, "At most 30%"),
	minDonationRupees: z.number().int().min(1, "At least ₹1"),
	maxDonationRupees: z.number().int().max(1000000, "At most ₹10,00,000"),
	// Current NGO terms version; bump it when the terms change so NGOs accept again
	ngoTermsVersion: z.string().trim().min(1),
	// Organisation that receives "NearBlood" donations when a request's NGO can't receive money yet ("" = off). Kept in full: no NGO share, no payout.
	platformOrganisationId: z.string().trim(),
	// Meta (Facebook) Pixel ID for ad tracking ("" = off). Loaded on public pages and sign-up screens, never in dashboards.
	metaPixelId: z.union([z.string().trim().regex(/^\d{10,20}$/, "A Pixel ID is 10-20 digits"), z.literal("")]),
});

export type TPlatformSettings = z.infer<typeof platformSettingsSchema>;

export const platformSettingsRefined = platformSettingsSchema.refine((value) => value.maxDonationRupees > value.minDonationRupees, {message: "Maximum must be more than the minimum", path: ["maxDonationRupees"]});

export const DEFAULT_PLATFORM_SETTINGS: TPlatformSettings = {
	requestsEnabled: false,
	requestAlertEmails: "",
	ngoResponseMinutes: 30,
	phoneLoginEnabled: false,
	nearbyNgoRadiusKm: 25,
	requestRadiusKm: 10,
	donationGapDaysMale: 90,
	donationGapDaysFemale: 120,
	certificateSignatoryName: "Anupam Kakati",
	certificateSignatoryTitle: "Director",
	certificateOrganisationLine: "NEAR BLOOD",
	supportEmail: "",
	supportPhone: "",
	platformFeePercent: 5,
	minDonationRupees: 10,
	maxDonationRupees: 100000,
	ngoTermsVersion: "2026-11",
	platformOrganisationId: "",
	metaPixelId: "",
};

// Settings anyone (including signed-out visitors) may read
export const PUBLIC_SETTING_KEYS = ["requestsEnabled", "phoneLoginEnabled", "nearbyNgoRadiusKm", "certificateSignatoryName", "certificateSignatoryTitle", "certificateOrganisationLine", "supportEmail", "supportPhone", "minDonationRupees", "maxDonationRupees", "ngoTermsVersion", "metaPixelId"] as const;
