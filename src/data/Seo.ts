import type {TFaq} from "@/data/Faqs";
import {BRAND_ASSETS} from "@/data/Brand";

// Public site address, used for canonical URLs, sitemap and structured data
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://nearblood.com").replace(/\/$/, "");
export const SITE_NAME = "NearBlood";
export const SITE_DESCRIPTION = "NearBlood connects patients with verified NGOs and blood donors in their area. Request blood, register as a donor, join blood donation camps and verify donation certificates.";

export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`);

// schema.org structured data (JSON-LD) builders
export const organizationJsonLd = (contact: {email?: string; phone?: string} = {}) => ({
	"@context": "https://schema.org",
	"@type": "Organization",
	"@id": `${SITE_URL}/#organization`,
	name: SITE_NAME,
	url: SITE_URL,
	logo: absoluteUrl(BRAND_ASSETS.logoPng),
	description: SITE_DESCRIPTION,
	areaServed: {"@type": "Country", name: "India"},
	...(contact.email || contact.phone ? {contactPoint: {"@type": "ContactPoint", contactType: "customer support", areaServed: "IN", availableLanguage: ["en", "hi"], ...(contact.email ? {email: contact.email} : {}), ...(contact.phone ? {telephone: contact.phone} : {})}} : {}),
});

export const websiteJsonLd = () => ({
	"@context": "https://schema.org",
	"@type": "WebSite",
	"@id": `${SITE_URL}/#website`,
	name: SITE_NAME,
	url: SITE_URL,
	inLanguage: "en-IN",
	publisher: {"@id": `${SITE_URL}/#organization`},
});

export const faqJsonLd = (faqs: TFaq[]) => ({
	"@context": "https://schema.org",
	"@type": "FAQPage",
	mainEntity: faqs.map((faq) => ({"@type": "Question", name: faq.question, acceptedAnswer: {"@type": "Answer", text: faq.answer}})),
});

export const breadcrumbJsonLd = (items: {name: string; path: string}[]) => ({
	"@context": "https://schema.org",
	"@type": "BreadcrumbList",
	itemListElement: items.map((item, index) => ({"@type": "ListItem", position: index + 1, name: item.name, item: absoluteUrl(item.path)})),
});
