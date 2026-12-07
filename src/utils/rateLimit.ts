// Simple in-memory rate limit (one app container, so memory is shared by every request).
// Returns true when the call is allowed. Resets on restart, which is fine for abuse protection.
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
	const now = Date.now();
	const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
	if (recent.length >= limit) {
		hits.set(key, recent);
		return false;
	}
	recent.push(now);
	hits.set(key, recent);
	if (hits.size > 10000) {
		for (const [entryKey, times] of hits) if (!times.some((time) => now - time < windowMs)) hits.delete(entryKey);
	}
	return true;
}

// Visitor IP behind nginx
export function clientIp(headers: Headers): string {
	return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
