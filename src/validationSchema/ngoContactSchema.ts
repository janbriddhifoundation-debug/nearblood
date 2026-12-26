import {z} from "zod";

export const ngoPhoneSchema = z.object({phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")});
