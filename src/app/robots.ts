import type {MetadataRoute} from "next";
import {SITE_URL as siteUrl} from "@/data/Seo";

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/ngo/", "/user", "/donor", "/view-certificate/", "/reviewer-login", "/company/", "/workplace/", "/respond/"]},
		sitemap: `${siteUrl}/sitemap.xml`,
	};
}
