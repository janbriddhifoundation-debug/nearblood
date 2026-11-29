import {runInBackground} from "@/services/messaging/background";
import {emailDonationReceipt, emailDonationReceivedNgo} from "@/services/messaging/emails";
import {waDonationReceipt, waDonationReceivedNgo} from "@/services/messaging/whatsappMessages";

// Email (and WhatsApp, when configured) after a successful donation: receipt to the payer, "donation received" to the NGO.
// Never throws.
export async function sendDonationMessages(donationId: string) {
	runInBackground(() => emailDonationReceipt(donationId));
	runInBackground(() => emailDonationReceivedNgo(donationId));
	runInBackground(() => waDonationReceipt(donationId));
	runInBackground(() => waDonationReceivedNgo(donationId));
}
