// Radii and donation gaps are admin settings now: see services/settingsService.ts

export const DONOR_STATUS_LABELS = {
	PENDING: {label: "Pending", color: "gold"},
	APPROVED: {label: "Approved", color: "green"},
	REJECTED: {label: "Rejected", color: "red"},
} as const;
