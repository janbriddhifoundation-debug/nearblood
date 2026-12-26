import {z} from "zod";
import {REQUESTER_CLOSE_REASONS} from "@/data/RequestEvents";

export const askDonorsSchema = z.object({donorIds: z.array(z.string().min(1)).min(1, "Choose at least one donor").max(100, "Ask at most 100 donors at a time")});

// The donor's answer. pauseRequests: also stop asking them for now (they turn it back on, or their NGO does)
export const donorAnswerSchema = z.object({answer: z.enum(["yes", "no"]), pauseRequests: z.boolean().optional()});

export const futureDateSchema = z.string().refine((value) => !Number.isNaN(Date.parse(value)) && Date.parse(value) > Date.now(), "Choose a date and time in the future");

// The requester changes a request that isn't fulfilled
export const requestStatusSchema = z.discriminatedUnion("action", [
	z.object({action: z.literal("new_date"), requirementDate: futureDateSchema}),
	z.object({action: z.literal("close"), reason: z.enum(REQUESTER_CLOSE_REASONS)}),
]);

// After the donation: did this donor give blood? null = undo
export const donatedSchema = z.object({donated: z.boolean().nullable()});

export const proofUploadSchema = z.object({
	requestId: z.string({required_error: "Request ID is required."}).min(1, "Request ID is required."),
	fileNames: z.array(z.string().min(1), {required_error: "Please upload at least one file."}).min(1, "Please upload at least one file.").max(5, "Upload at most 5 files."),
	feedback: z.string().trim().max(600).nullish(),
});
