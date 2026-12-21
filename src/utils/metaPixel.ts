// Meta (Facebook) Pixel: loaded only when an admin has set a Pixel ID (Settings → Ad Tracking), and only outside dashboards.
type TFbq = ((...args: unknown[]) => void) & {callMethod?: (...args: unknown[]) => void; queue: unknown[][]; push: TFbq; loaded: boolean; version: string; disablePushState?: boolean; allowDuplicatePageViews?: boolean};

declare global {
	interface Window {
		fbq?: TFbq;
		_fbq?: TFbq;
	}
}

// Dashboards stay untracked; only the sign-up screens inside them count
const UNTRACKED_PREFIXES = ["/admin", "/user", "/donor", "/ngo", "/api"];
const ONBOARDING_PATHS = ["/ngo/registration", "/ngo/awaiting-approval", "/donor/registration", "/donor/awaiting-approval"];

export function isPixelPath(pathname: string) {
	if (ONBOARDING_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return true;
	return !UNTRACKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

let pending: {event: string; params?: Record<string, unknown>; custom: boolean}[] = [];
let state: "unknown" | "on" | "off" = "unknown";

function send({event, params, custom}: {event: string; params?: Record<string, unknown>; custom: boolean}) {
	window.fbq?.(custom ? "trackCustom" : "track", event, params ?? {});
}

export function loadMetaPixel(pixelId: string) {
	if (typeof window === "undefined" || state === "on") return;
	if (!window.fbq) {
		const fbq = function (...args: unknown[]) {
			if (fbq.callMethod) fbq.callMethod(...args);
			else fbq.queue.push(args);
		} as TFbq;
		fbq.push = fbq;
		fbq.loaded = true;
		fbq.version = "2.0";
		fbq.queue = [];
		// We send PageView ourselves (public pages only); stop the Pixel counting every in-app navigation, dashboards included
		fbq.disablePushState = true;
		// ...and let our own PageView per page through (the Pixel otherwise drops every PageView after the first one; trackPageView prevents real duplicates)
		fbq.allowDuplicatePageViews = true;
		window.fbq = fbq;
		window._fbq = fbq;
		const script = document.createElement("script");
		script.async = true;
		script.src = "https://connect.facebook.net/en_US/fbevents.js";
		document.head.appendChild(script);
	}
	// No automatic button/form scraping: only the events we send ourselves
	window.fbq("set", "autoConfig", false, pixelId);
	window.fbq("init", pixelId);
	state = "on";
	pending.forEach(send);
	pending = [];
}

// Called when settings say the Pixel is off: drop anything queued while we didn't know yet
export function disableMetaPixel() {
	state = "off";
	pending = [];
}

// Standard events (PageView, Lead, CompleteRegistration) or a custom event name.
// Meta restricts Lead and CompleteRegistration for this site (health category) and drops them, so sign-ups are also
// sent as custom events (data/PixelEvents.ts) that ads can count and optimise on.
// Resolves after a short wait when something was sent, so a full-page redirect right after doesn't cut the request off.
export function trackPixel(event: string, params?: Record<string, unknown>, {custom = false}: {custom?: boolean} = {}): Promise<void> {
	if (typeof window === "undefined" || state === "off") return Promise.resolve();
	if (state === "unknown") {
		pending.push({event, params, custom});
		return Promise.resolve();
	}
	send({event, params, custom});
	return new Promise((resolve) => setTimeout(resolve, 300));
}

let lastPageView = "";

// One PageView per page (effects can run twice for the same path)
export function trackPageView(pathname: string) {
	if (pathname === lastPageView) return;
	lastPageView = pathname;
	void trackPixel("PageView");
}

// Fire an event at most once per browser (e.g. reaching the NGO form)
// Resolves like trackPixel, so a redirect right after (e.g. to Google sign-in) can wait for it
export function trackPixelOnce(key: string, event: string, params?: Record<string, unknown>, options: {custom?: boolean} = {}): Promise<void> {
	try {
		const storageKey = `nb-pixel-${key}`;
		if (localStorage.getItem(storageKey)) return Promise.resolve();
		localStorage.setItem(storageKey, "1");
	} catch {
		// storage blocked: still send
	}
	return trackPixel(event, params, options);
}
