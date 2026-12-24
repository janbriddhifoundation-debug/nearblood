// Request status = the latest RequestActivity row. Labels and colours for every screen that shows it.
export const REQUEST_STATUS: Record<string, {label: string; color: string}> = {
	REQUEST_SENT: {label: "Finding a Donor", color: "gold"},
	DONORS_ASSIGNED: {label: "Donor Confirmed", color: "blue"},
	DONATION_PROOF_SUBMITTED: {label: "Proof Submitted", color: "purple"},
	REQUEST_CLOSED: {label: "Fulfilled", color: "green"},
	// The needed time passed and no donor was found
	REQUEST_EXPIRED: {label: "Expired - No Donor Found", color: "default"},
	// The requester closed it: blood found elsewhere, or no longer needed
	REQUEST_CANCELLED: {label: "Closed by Requester", color: "default"},
};

// NGOs can still ask and confirm donors in these
export const OPEN_REQUEST_STATUSES = ["REQUEST_SENT", "DONORS_ASSIGNED"];

export const isOpenRequest = (status: string | null | undefined) => !!status && OPEN_REQUEST_STATUSES.includes(status);
export const getRequestStatus = (status: string | null | undefined) => REQUEST_STATUS[status ?? ""] ?? {label: "Unknown", color: "default"};
