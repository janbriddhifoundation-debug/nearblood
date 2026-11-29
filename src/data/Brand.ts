// NearBlood brand kit (public/brand, see BRAND-README.txt for usage rules)
export const BRAND_COLORS = {
	bloodRed: "#E11D2E",
	iconRed: "#D91A2B",
	redOnDark: "#F2303F",
	ink: "#1B1F2A",
	night: "#14171F",
};

export const BRAND_ASSETS = {
	// Light backgrounds
	logo: "/brand/nearblood-logo-horizontal-light.svg",
	// Dark or photo backgrounds
	logoOnDark: "/brand/nearblood-logo-horizontal-dark.svg",
	logoMonoWhite: "/brand/nearblood-logo-horizontal-mono-white.svg",
	logoStacked: "/brand/nearblood-logo-stacked-light.svg",
	mark: "/brand/nearblood-mark-light.svg",
	// PNG for html2canvas (certificates) and emails
	logoPng: "/brand/nearblood-logo-horizontal-light-2000.png",
	appIcon: "/brand/nearblood-app-icon-red-512.png",
};

// Public image URLs for files in R2 (same-origin, so html2canvas can draw them on certificates)
export function getNgoLogoUrl(filekey?: string | null) {
	return filekey ? `/api/s3/ngo-logos/${filekey}` : null;
}

export function getSiteImageUrl(filekey?: string | null) {
	return filekey ? `/api/s3/site-content/${filekey}` : null;
}
