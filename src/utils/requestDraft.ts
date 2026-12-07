// What a visitor typed in the home page quick request, kept in the browser so it survives sign-in
// and fills the full request form (views/UserRequestView.tsx). Expires after a day.
export type TRequestDraft = {
	bloodGroup: string;
	units: number;
	locationName: string;
	latitude: string;
	longitude: string;
	requirementDate: string;
	urgency: "low" | "medium" | "high";
	savedAt: number;
};

const KEY = "nb-request-draft";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function saveRequestDraft(draft: Omit<TRequestDraft, "savedAt">) {
	try {
		localStorage.setItem(KEY, JSON.stringify({...draft, savedAt: Date.now()}));
	} catch {
		// Private mode / storage full: the full form just starts empty
	}
}

export function loadRequestDraft(): TRequestDraft | null {
	try {
		const draft = JSON.parse(localStorage.getItem(KEY) ?? "null") as TRequestDraft | null;
		if (!draft || Date.now() - draft.savedAt > MAX_AGE_MS) return null;
		return draft;
	} catch {
		return null;
	}
}

export function clearRequestDraft() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// ignore
	}
}
