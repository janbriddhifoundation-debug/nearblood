// In-app browsers (Facebook, Instagram, Messenger, LinkedIn...) where Google blocks sign-in ("disallowed_useragent").
// Ad clicks open in these, so sign-in has to send people to their real browser first.
const IN_APP_PATTERNS = [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i, /Instagram/i, /Messenger/i, /LinkedInApp/i, /\bLine\//i, /Snapchat/i, /Twitter/i, /; wv\)/i];

export function isInAppBrowser(userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent) {
	return IN_APP_PATTERNS.some((pattern) => pattern.test(userAgent));
}

export function getMobilePlatform(userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent): "android" | "ios" | "other" {
	if (/Android/i.test(userAgent)) return "android";
	if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
	return "other";
}

// A link that opens the page in the phone's own browser: Chrome on Android, Safari on iPhone
export function getOpenInBrowserUrl(url: string, platform = getMobilePlatform()) {
	const {host, pathname, search, hash} = new URL(url);
	if (platform === "android") return `intent://${host}${pathname}${search}${hash}#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(url)};end`;
	if (platform === "ios") return `x-safari-https://${host}${pathname}${search}${hash}`;
	return url;
}
