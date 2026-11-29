import {z} from "zod";

export const ngoBankAccountSchema = z
	.object({
		accountHolderName: z.string().trim().min(3, "Enter the name exactly as on the bank account").max(120),
		accountNumber: z.string().trim().regex(/^\d{9,18}$/, "Account number must be 9 to 18 digits"),
		confirmAccountNumber: z.string().trim(),
		ifsc: z
			.string()
			.trim()
			.toUpperCase()
			.regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC, e.g. SBIN0001234"),
		bankName: z.string().trim().min(2, "Enter the bank name"),
		branchName: z.string().trim().optional(),
		upiId: z.union([z.string().trim().regex(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID, e.g. ngo@okaxis"), z.literal("")]).optional(),
		pan: z
			.string()
			.trim()
			.toUpperCase()
			.regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Enter a valid PAN, e.g. AAATN1234C"),
		reg80GNumber: z.string().trim().max(60).optional(),
		reg80GValidTill: z.string().optional().nullable(),
		cancelledChequeFilekey: z.string().min(1, "Upload a cancelled cheque or bank letter"),
	})
	.refine((value) => value.accountNumber === value.confirmAccountNumber, {message: "Account numbers don't match", path: ["confirmAccountNumber"]});

export const bankReviewSchema = z
	.object({
		status: z.enum(["VERIFIED", "REJECTED"]),
		reviewNote: z.string().trim().max(500).optional(),
	})
	.refine((value) => value.status !== "REJECTED" || !!value.reviewNote, {message: "Tell the NGO what to fix", path: ["reviewNote"]});

export type TNgoBankAccount = z.infer<typeof ngoBankAccountSchema>;
