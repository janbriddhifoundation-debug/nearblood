import {z} from "zod";

export const userUpdateSchema = z
	.object({
		status: z.enum(["active", "suspended"]).optional(),
		// Only between the two personal roles, or back to "no role" so the person chooses again
		role: z.enum(["user", "donor"]).nullable().optional(),
		reason: z.string().trim().max(300).optional(),
	})
	.refine((value) => value.status !== undefined || value.role !== undefined, {message: "Nothing to update"});

export const staffInviteSchema = z.object({
	email: z.string().trim().toLowerCase().email("Enter a valid email"),
	staffRole: z.enum(["super_admin", "moderator", "support"], {errorMap: () => ({message: "Choose a staff role"})}),
});

export const staffUpdateSchema = z.object({
	staffRole: z.enum(["super_admin", "moderator", "support"], {errorMap: () => ({message: "Choose a staff role"})}),
});

export const proofReviewSchema = z
	.object({
		reviewStatus: z.enum(["VERIFIED", "REJECTED"]),
		reviewNote: z.string().trim().max(500).optional(),
	})
	.refine((value) => value.reviewStatus !== "REJECTED" || !!value.reviewNote, {message: "Please say why the proof is rejected", path: ["reviewNote"]});

export const certificateRevokeSchema = z.object({
	revokeReason: z.string().trim().min(5, "Please give a reason (at least 5 characters)").max(300),
});

export const eventFeatureSchema = z.object({
	isFeatured: z.boolean(),
});
