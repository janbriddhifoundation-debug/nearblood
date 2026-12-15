import type {MetadataRoute} from "next";
import {getPublicNgos} from "@/services/publicNgoService";
import {SITE_URL as siteUrl} from "@/data/Seo";

export const dynamic = "force-dynamic";

const STATIC_PAGES: {path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]}[] = [
	{path: "", priority: 1, changeFrequency: "daily"},
	{path: "/ngos", priority: 0.9, changeFrequency: "daily"},
	{path: "/for-donors", priority: 0.8, changeFrequency: "monthly"},
	{path: "/for-ngos", priority: 0.8, changeFrequency: "monthly"},
	{path: "/for-companies", priority: 0.8, changeFrequency: "monthly"},
	{path: "/about", priority: 0.6, changeFrequency: "monthly"},
	{path: "/privacy", priority: 0.3, changeFrequency: "yearly"},
	{path: "/terms", priority: 0.3, changeFrequency: "yearly"},
	{path: "/refund-policy", priority: 0.3, changeFrequency: "yearly"},
	{path: "/contact", priority: 0.5, changeFrequency: "yearly"},
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const entries: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({url: `${siteUrl}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority}));
	try {
		const ngos = await getPublicNgos();
		for (const ngo of ngos) entries.push({url: `${siteUrl}/ngos/${ngo.id}`, changeFrequency: "weekly", priority: 0.7});
	} catch (error) {
		// Static pages are still worth listing if the DB is unreachable
		console.error("Sitemap NGO list failed:", error);
	}
	return entries;
}
