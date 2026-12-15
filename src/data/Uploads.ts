// What each upload accepts. Shared by the upload API (enforced) and the forms (shown to people + checked before upload).

export type TUploadKind = "document" | "image";

export const UPLOAD_RULES: Record<TUploadKind, {mimeTypes: string[]; accept: string; label: string; maxMb: number}> = {
	// Certificates, ID proofs, cancelled cheques: scans or photos
	document: {mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"], accept: ".pdf,.jpg,.jpeg,.png,.webp", label: "PDF, JPG, PNG or WebP", maxMb: 5},
	// Shown on the site as pictures: logos, donor photos, camp banners
	image: {mimeTypes: ["image/jpeg", "image/png", "image/webp"], accept: ".jpg,.jpeg,.png,.webp", label: "JPG, PNG or WebP", maxMb: 5},
};

// Upload "type" sent by the forms -> which rule applies
export const UPLOAD_TYPE_KIND: Record<string, TUploadKind> = {
	TEMP_BLOOD_DONATION_PROOF: "image", // shown inline as a picture in several screens
	TEMP_NGO_REG_CERTIFICATE: "document",
	TEMP_NGO_CONTACT_ID_PROOF: "document",
	TEMP_NGO_CANCELLED_CHEQUE: "document",
	TEMP_DONOR_PHOTO: "image",
	TEMP_NGO_EVENT_IMAGE: "image",
	TEMP_NGO_LOGO: "image",
	TEMP_COMPANY_LOGO: "image",
	TEMP_SITE_IMAGE: "image",
};

export const uploadHint = (kind: TUploadKind) => `${UPLOAD_RULES[kind].label}, up to ${UPLOAD_RULES[kind].maxMb} MB`;

export const isPdfUrl = (url: string | null | undefined) => !!url && /\.pdf($|\?)/i.test(url);
