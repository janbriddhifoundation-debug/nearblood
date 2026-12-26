import type {TWhatsappEvent} from "@/validationSchema/integrationSchema";

// The same news goes out as a website alert, an email and a WhatsApp message. This ties the three together for "Who was told".
export type TMessageAudience = "requester" | "ngo" | "donor" | "team";

export const REQUEST_MESSAGE_TOPICS: {key: string; label: string; audience: TMessageAudience; notification?: string[]; email?: string; whatsapp?: TWhatsappEvent}[] = [
	{key: "received", label: "Request received", audience: "requester", email: "request_received"},
	{key: "donorFound", label: "Donor confirmed", audience: "requester", notification: ["DONORS_FOUND"], email: "donors_confirmed", whatsapp: "donorsAssignedRequester"},
	{key: "donorRemoved", label: "Donor can't come", audience: "requester", notification: ["DONOR_REMOVED"]},
	{key: "stillNeeded", label: "Do you still need blood?", audience: "requester", notification: ["REQUEST_STILL_NEEDED"], email: "request_still_needed"},
	{key: "proofReminder", label: "Please upload proof", audience: "requester", notification: ["PROOF_REMINDER"], email: "proof_reminder", whatsapp: "proofReminder"},
	{key: "proofRejected", label: "Proof rejected", audience: "requester", notification: ["PROOF_REJECTED"], email: "proof_rejected", whatsapp: "proofRejected"},
	{key: "fulfilled", label: "Request fulfilled", audience: "requester", notification: ["REQUEST_FULFILLED"], email: "request_fulfilled", whatsapp: "requestFulfilled"},
	{key: "cancelled", label: "Request closed", audience: "requester", notification: ["REQUEST_CANCELLED"], email: "request_cancelled"},
	{key: "expired", label: "Request expired", audience: "requester", notification: ["REQUEST_EXPIRED"], email: "request_expired"},

	{key: "newRequest", label: "New request", audience: "ngo", notification: ["NEW_REQUEST_NEARBY"], email: "new_request_ngo", whatsapp: "newRequestNgo"},
	{key: "donorAnswered", label: "Donor said yes", audience: "ngo", notification: ["DONOR_ACCEPTED"], email: "donor_accepted"},
	{key: "donorDeclined", label: "Donor can't donate after all", audience: "ngo", notification: ["DONOR_DECLINED"]},
	{key: "ngoProof", label: "Proof uploaded", audience: "ngo", notification: ["PROOF_UPLOADED"], email: "proof_uploaded_ngo"},
	{key: "ngoProofReminder", label: "Did the donation happen?", audience: "ngo", notification: ["PROOF_REMINDER"], email: "proof_reminder_ngo"},
	{key: "ngoProofRejected", label: "Proof rejected", audience: "ngo", notification: ["PROOF_REJECTED"], email: "proof_rejected", whatsapp: "proofRejected"},
	{key: "ngoCancelled", label: "Request closed", audience: "ngo", notification: ["REQUEST_CANCELLED"], email: "request_cancelled_ngo"},
	{key: "ngoExpired", label: "Request expired", audience: "ngo", notification: ["REQUEST_EXPIRED"]},

	{key: "donorAsk", label: "Can you donate?", audience: "donor", notification: ["DONOR_ASK"], email: "donor_ask", whatsapp: "donorAsk"},
	{key: "donorConfirmed", label: "Confirmed to donate", audience: "donor", notification: ["DONOR_ASSIGNED"], email: "donor_confirmed", whatsapp: "donorAssigned"},
	{key: "donationReminder", label: "Donation reminder", audience: "donor", email: "donation_reminder"},
	{key: "notNeeded", label: "No need to come", audience: "donor", notification: ["DONATION_NOT_NEEDED"], email: "donor_not_needed"},
	{key: "certificate", label: "Certificate ready", audience: "donor", notification: ["CERTIFICATE_ISSUED"], email: "certificate_issued", whatsapp: "certificateIssued"},

	{key: "teamNew", label: "New request", audience: "team", notification: ["TEAM_REQUEST_NEW"], email: "team_request_new"},
	{key: "teamReopened", label: "Request sent again", audience: "team", notification: ["TEAM_REQUEST_REOPENED"], email: "team_request_reopened"},
	{key: "teamCancelled", label: "Request closed", audience: "team", notification: ["TEAM_REQUEST_CANCELLED"], email: "team_request_cancelled"},
	{key: "teamExpired", label: "Request expired", audience: "team", notification: ["TEAM_REQUEST_EXPIRED"], email: "team_request_expired"},
];

export type TRequestMessageCell = {status: "SENT" | "DELIVERED" | "READ" | "UNREAD" | "FAILED" | "SKIPPED"; at: string; count: number; error?: string | null; messageId?: string; canResend?: boolean};
export type TRequestMessageRow = {key: string; audience: TMessageAudience; recipient: string; topic: string; website: TRequestMessageCell | null; email: TRequestMessageCell | null; whatsapp: TRequestMessageCell | null; at: string};
