import type {MetadataRoute} from "next";
import {BRAND_COLORS} from "@/data/Brand";
import {SITE_DESCRIPTION, SITE_NAME} from "@/data/Seo";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: SITE_NAME,
		short_name: SITE_NAME,
		description: SITE_DESCRIPTION,
		start_url: "/",
		display: "standalone",
		background_color: "#ffffff",
		theme_color: BRAND_COLORS.bloodRed,
		icons: [
			{src: "/brand/nearblood-app-icon-red-192.png", sizes: "192x192", type: "image/png"},
			{src: "/brand/nearblood-app-icon-red-512.png", sizes: "512x512", type: "image/png"},
			{src: "/brand/favicon-app.svg", sizes: "any", type: "image/svg+xml"},
		],
	};
}
