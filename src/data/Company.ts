// Workplace blood donor programme: constants shared by the company forms, APIs and public pages

export const COMPANY_TYPES = ["Private Limited", "Public Limited", "LLP", "Partnership / Proprietorship", "PSU / Government", "Multinational (India Office)", "Startup", "Other"];

export const COMPANY_EMPLOYEE_COUNTS = ["1–50", "51–200", "201–1,000", "1,001–5,000", "More than 5,000"];

export const COMPANY_INDUSTRIES = ["IT & Software", "Banking & Finance", "Manufacturing", "Healthcare & Pharma", "Education", "Retail & E-commerce", "Telecom & Media", "Energy & Utilities", "Logistics & Transport", "Hospitality & Travel", "Construction & Real Estate", "Government", "Other"];

export const ENQUIRY_KINDS = [
	{value: "PROGRAMME", label: "Start an employee donor programme"},
	{value: "CAMP", label: "Host a blood donation camp at our office"},
	{value: "CSR", label: "CSR partnership"},
	{value: "DONATION", label: "Donate to NearBlood"},
	{value: "OTHER", label: "Something else"},
] as const;

export type TEnquiryKind = (typeof ENQUIRY_KINDS)[number]["value"];

export const enquiryKindLabel = (kind: string) => ENQUIRY_KINDS.find((item) => item.value === kind)?.label ?? kind;

// Work email check for employees joining a company that requires it
export const WORK_EMAIL_CODE_TTL_MINUTES = 15;
export const WORK_EMAIL_MAX_ATTEMPTS = 5;
export const WORK_EMAIL_MAX_SENDS = 3; // per 15 minutes

// "Acme's", "Acme Technologies'"
export const possessive = (name: string) => (/s$/i.test(name.trim()) ? `${name.trim()}'` : `${name.trim()}'s`);

export const getWorkplaceJoinPath = (inviteCode: string) => `/workplace/${inviteCode}`;

export function getCompanyLogoUrl(filekey?: string | null) {
	return filekey ? `/api/s3/company-logos/${filekey}` : null;
}

// "acme.com" from "someone@Acme.com"
export const emailDomainOf = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";

// Jan Briddhi Foundation's registrations, shown on the CSR sections (numbers are shared by email, not published)
export const CSR_CREDENTIALS = [
	{title: "CSR-1", text: "registered with the Ministry of Corporate Affairs to receive CSR funds"},
	{title: "12A", text: "registered as a charitable organisation under the Income Tax Act"},
	{title: "80G", text: "donations qualify for a tax deduction, with a receipt for every donation"},
];

export const CSR_USES = [
	"Running and improving the NearBlood platform, free for patients, donors and NGOs",
	"Blood donation camps in underserved districts",
	"Donor awareness drives in colleges and workplaces",
	"Support for partner NGOs that coordinate emergency requests",
];
