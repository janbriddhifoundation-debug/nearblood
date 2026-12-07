"use client";

import {useEffect, useState} from "react";
import {usePathname} from "next/navigation";
import axios from "axios";
import {disableMetaPixel, isPixelPath, loadMetaPixel, trackPageView} from "@/utils/metaPixel";

// Loads the Meta Pixel when Settings → Ad Tracking has a Pixel ID, and counts page views on public pages and sign-up screens
const MetaPixel = () => {
	const pathname = usePathname();
	const [pixelId, setPixelId] = useState<string | null>(null);

	useEffect(() => {
		axios
			.get("/api/v1/public/settings")
			.then(({data}) => setPixelId(data?.settings?.metaPixelId || ""))
			.catch(() => setPixelId(""));
	}, []);

	useEffect(() => {
		if (pixelId === null) return;
		if (!pixelId || !isPixelPath(pathname)) {
			if (!pixelId) disableMetaPixel();
			return;
		}
		loadMetaPixel(pixelId);
		trackPageView(pathname);
	}, [pixelId, pathname]);

	return null;
};

export default MetaPixel;
