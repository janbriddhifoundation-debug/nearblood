import {z} from "zod";
import {ADMIN_CLOSE_REASONS} from "@/data/RequestEvents";
import {REQUEST_STATUS} from "@/data/RequestStatus";
import {futureDateSchema} from "@/validationSchema/donorAskSchema";

const noteSchema = z.string().trim().min(2, "Write a short note").max(1000, "Keep it under 1000 characters");

export const requestActionSchema = z.discriminatedUnion("action", [
	z.object({action: z.literal("note"), note: noteSchema}),
	z.object({action: z.literal("assign"), userId: z.string().min(1).nullable()}),
	z.object({action: z.literal("send_to_ngo"), organisationId: z.string().min(1, "Choose an NGO")}),
	z.object({action: z.literal("remind_ngo"), organisationId: z.string().min(1, "Choose an NGO")}),
	z.object({action: z.literal("resend"), messageId: z.string().min(1)}),
	z.object({action: z.literal("new_date"), requirementDate: futureDateSchema}),
	z
		.object({action: z.literal("close"), reason: z.enum(ADMIN_CLOSE_REASONS), note: z.string().trim().max(1000).optional()}),
]);
export type TRequestAction = z.infer<typeof requestActionSchema>;

export const requestListSchema = z.object({
	page: z.coerce.number().int().min(1).catch(1),
	pageSize: z.coerce.number().int().min(1).max(100).catch(10),
	status: z.string().refine((value) => value in REQUEST_STATUS).optional().catch(undefined),
	bloodGroup: z.string().max(20).optional(),
	search: z.string().trim().max(100).optional(),
	attention: z.string().optional(),
	mine: z.string().optional(),
});
