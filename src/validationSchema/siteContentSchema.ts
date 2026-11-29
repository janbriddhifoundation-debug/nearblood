import {z} from "zod";

export const supporterSchema = z.object({
	name: z.string().trim().min(2, "Enter the supporter's name").max(100),
	logoFilekey: z.string().min(1, "Upload a logo"),
	websiteUrl: z.union([z.string().trim().url("Enter a full URL, e.g. https://example.org"), z.literal("")]).optional(),
	showOnCertificate: z.boolean(),
	showOnHomepage: z.boolean(),
	sortOrder: z.number().int().min(0).max(999),
	isActive: z.boolean(),
});

export const testimonialSchema = z.object({
	name: z.string().trim().min(2, "Enter a name").max(80),
	designation: z.string().trim().max(120).optional(),
	quote: z.string().trim().min(20, "The story should be at least 20 characters").max(600, "Keep it under 600 characters"),
	photoFilekey: z.string().optional().nullable(),
	isPublished: z.boolean(),
	sortOrder: z.number().int().min(0).max(999),
});

export type TSupporterInput = z.infer<typeof supporterSchema>;
export type TTestimonialInput = z.infer<typeof testimonialSchema>;
