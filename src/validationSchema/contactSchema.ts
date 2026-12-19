import {z} from "zod";

// Topics on the public contact form (/contact)
export const CONTACT_TOPICS = ["Blood request", "Becoming a donor", "NGO partnership", "Company or CSR", "Donation or payment", "Technical problem", "Other"];

export const contactSchema = z.object({
	topic: z.enum(CONTACT_TOPICS as [string, ...string[]], {errorMap: () => ({message: "Please choose a topic"})}),
	name: z.string().trim().min(2, "Enter your name").max(80),
	email: z.string().trim().email("Enter a valid email"),
	message: z.string().trim().min(10, "Please write at least 10 characters").max(3000, "Message can't exceed 3000 characters"),
	// Honeypot: real people never see or fill this
	website: z.string().optional(),
});

export type TContactMessage = Omit<z.infer<typeof contactSchema>, "website">;
