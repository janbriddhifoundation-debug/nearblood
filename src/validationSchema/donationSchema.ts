import {z} from "zod";

export const createDonationSchema = z.object({
	requestId: z.string().min(1),
	organisationId: z.string().min(1, "Choose an NGO"),
	amountRupees: z.number({invalid_type_error: "Enter an amount"}).int("Whole rupees only").positive("Enter an amount"),
	gateway: z.enum(["RAZORPAY", "CCAVENUE"], {errorMap: () => ({message: "Choose a payment method"})}),
	payerName: z.string().trim().max(100).optional(),
	payerPhone: z.union([z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"), z.literal("")]).optional(),
	message: z.string().trim().max(300, "Keep the message under 300 characters").optional(),
});

export const razorpayVerifySchema = z.object({
	donationId: z.string().min(1),
	razorpay_order_id: z.string().min(1),
	razorpay_payment_id: z.string().min(1),
	razorpay_signature: z.string().min(1),
});

export type TCreateDonation = z.infer<typeof createDonationSchema>;
