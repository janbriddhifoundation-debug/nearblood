import {z} from "zod";
import {COMPANY_EMPLOYEE_COUNTS, COMPANY_INDUSTRIES, COMPANY_TYPES, ENQUIRY_KINDS} from "@/data/Company";

const indianPhone = z.string().trim().regex(/^[6-9]\d{9}$/, {message: "Enter a valid 10-digit mobile number"});
const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`).optional().or(z.literal(""));
const domain = z
	.string()
	.trim()
	.toLowerCase()
	.transform((value) => value.replace(/^@/, ""))
	.pipe(z.string().regex(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Enter a domain like yourcompany.com"));

const officeSchema = z.object({
	locationName: z.string().trim().min(2, "Pick the office location").max(200),
	latitude: z.number().min(-90).max(90).nullable().optional(),
	longitude: z.number().min(-180).max(180).nullable().optional(),
});

// Shared by registration and the profile page
export const companyDetailsSchema = z.object({
	name: z.string().trim().min(2, "Enter the company name").max(120),
	type: z.enum(COMPANY_TYPES as [string, ...string[]], {errorMap: () => ({message: "Choose the company type"})}),
	industry: z.enum(COMPANY_INDUSTRIES as [string, ...string[]]).optional().or(z.literal("")),
	registrationNo: optionalText(30),
	website: optionalText(200),
	employeeCount: z.enum(COMPANY_EMPLOYEE_COUNTS as [string, ...string[]]).optional().or(z.literal("")),
	address: optionalText(300),
	contactName: z.string().trim().min(2, "Enter the contact person's name").max(80),
	designation: optionalText(80),
	contactEmail: z.string().trim().email("Enter a valid email"),
	contactPhone: indianPhone,
	offices: z.array(officeSchema).min(1, "Add at least one office location").max(20, "At most 20 offices"),
	emailDomains: z.array(domain).max(5, "At most 5 domains"),
	requireWorkEmail: z.boolean(),
	csrInterest: z.boolean(),
});

export const companyRegistrationSchema = companyDetailsSchema
	.extend({termsAccepted: z.literal(true, {errorMap: () => ({message: "Please accept the terms to continue"})})})
	.refine((value) => !value.requireWorkEmail || value.emailDomains.length > 0, {message: "Add your work email domain to require work emails", path: ["emailDomains"]});

export const companyProfileSchema = companyDetailsSchema.refine((value) => !value.requireWorkEmail || value.emailDomains.length > 0, {message: "Add your work email domain to require work emails", path: ["emailDomains"]});

export type TCompanyDetails = z.infer<typeof companyDetailsSchema>;

// Public "talk to us" form and the dashboard camp/CSR requests
export const companyEnquirySchema = z.object({
	kind: z.enum(ENQUIRY_KINDS.map((item) => item.value) as [string, ...string[]]),
	name: z.string().trim().min(2, "Enter your name").max(80),
	companyName: z.string().trim().min(2, "Enter the company name").max(120),
	email: z.string().trim().email("Enter a valid email"),
	phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number").optional().or(z.literal("")),
	city: optionalText(80),
	message: optionalText(1000),
	// Honeypot: real people never see or fill this
	website: z.string().optional(),
});

// Employee joining their company's programme
export const workplaceJoinSchema = z.object({
	officeId: z.string().optional().or(z.literal("")),
	department: optionalText(60),
	shareName: z.boolean(),
	shareBloodGroup: z.boolean(),
});

export const workEmailSendSchema = z.object({email: z.string().trim().email("Enter your work email")});
export const workEmailVerifySchema = z.object({email: z.string().trim().email(), code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code")});

export const companyRejectSchema = z.object({reason: z.string().trim().min(5, "Tell the company what to fix").max(500)});
