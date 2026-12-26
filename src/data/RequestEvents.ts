// antd's own "blue" on a timeline is the brand red, which reads as a problem
const BLUE = "#2a78d6";

// Steps kept in RequestEvent, with the wording for the admin history
export const REQUEST_EVENTS = {
	SENT: {label: "Request sent", color: BLUE},
	REOPENED: {label: "Reopened and sent again", color: BLUE},
	DATE_CHANGED: {label: "New date chosen, sent again", color: BLUE},
	NGO_ALERTED: {label: "NGO alerted", color: BLUE},
	NGO_REMINDED: {label: "NGO reminded", color: BLUE},
	NO_NGO_NEARBY: {label: "No NGO near the hospital", color: "red"},
	NGO_VIEWED: {label: "NGO saw the request", color: "gray"},
	DONORS_VIEWED: {label: "NGO opened Find Donors", color: "gray"},
	DONOR_ASKED: {label: "Donor asked", color: BLUE},
	DONOR_ACCEPTED: {label: "Donor said yes", color: "green"},
	DONOR_DECLINED: {label: "Donor said no", color: "gray"},
	DONOR_CONFIRMED: {label: "Donor confirmed", color: "green"},
	DONOR_REMOVED: {label: "Donor taken off", color: "red"},
	STILL_NEEDED_ASKED: {label: "Asked the family: do you still need blood?", color: "orange"},
	PROOF_UPLOADED: {label: "Donation proof uploaded", color: "green"},
	PROOF_VERIFIED: {label: "Proof verified", color: "green"},
	PROOF_REJECTED: {label: "Proof rejected", color: "red"},
	FULFILLED: {label: "Fulfilled", color: "green"},
	CERTIFICATE_ISSUED: {label: "Certificate issued", color: "green"},
	CANCELLED: {label: "Closed without a donation", color: "red"},
	EXPIRED: {label: "Expired, no donor found", color: "red"},
	NOTE: {label: "Note", color: "orange"},
	ASSIGNED: {label: "Follow-up assigned", color: "gray"},
	MESSAGE_RESENT: {label: "Message sent again", color: "gray"},
} as const;

export type TRequestEventType = keyof typeof REQUEST_EVENTS;
export type TRequestActorType = "SYSTEM" | "REQUESTER" | "NGO" | "DONOR" | "ADMIN";

// Why a request was closed without a donation. The requester picks from the first two; our team from all.
export const CLOSE_REASONS: Record<string, string> = {
	found_elsewhere: "Found blood elsewhere",
	not_needed: "Blood no longer needed",
	duplicate: "Duplicate request",
	not_genuine: "Not a real request",
	other: "Other reason",
};
export const REQUESTER_CLOSE_REASONS = ["found_elsewhere", "not_needed"] as const;
export const ADMIN_CLOSE_REASONS = ["found_elsewhere", "not_needed", "duplicate", "not_genuine", "other"] as const;
// Requests closed before 2026-12-26 have no reason
export const closeReasonLabel = (reason: string | null | undefined) => (reason ? (CLOSE_REASONS[reason] ?? reason) : "Reason not recorded");

// "Needs attention" rules for the team
export const ATTENTION_NEEDED_WITHIN_HOURS = 6;
export const ATTENTION_QUICK_CANCEL_MINUTES = 10;
// A quick cancellation stays on the list this long, or until someone adds a note
export const ATTENTION_QUICK_CANCEL_DAYS = 7;

export type TAttentionKey = "noNgo" | "notOpened" | "noDonor" | "neededSoon" | "quickCancel";
export const ATTENTION_LABELS: Record<TAttentionKey, string> = {
	noNgo: "No NGO nearby",
	notOpened: "No NGO has opened it",
	noDonor: "No matching donor free",
	neededSoon: "Needed soon, no donor",
	quickCancel: "Closed within minutes",
};
