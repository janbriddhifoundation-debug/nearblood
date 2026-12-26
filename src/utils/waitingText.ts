// Minutes as short words: "4 min", "3 h 20 min", "2 days"
export function waitingText(minutes: number) {
	const total = Math.max(0, Math.round(minutes));
	if (total < 60) return `${total} min`;
	if (total < 24 * 60) return `${Math.floor(total / 60)} h${total % 60 ? ` ${total % 60} min` : ""}`;
	const days = Math.floor(total / (24 * 60));
	return `${days} day${days === 1 ? "" : "s"}`;
}
