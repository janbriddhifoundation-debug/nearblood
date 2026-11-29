import type {MetadataRoute} from "next";

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://nearblood.com").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/ngo/", "/user", "/donor", "/view-certificate/"]},
		sitemap: `${siteUrl}/sitemap.xml`,
	};
}
