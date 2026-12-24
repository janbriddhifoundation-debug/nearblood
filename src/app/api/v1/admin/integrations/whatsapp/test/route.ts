import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {requireAdmin} from "@/services/userService";
import {getIntegration} from "@/services/integrationService";
import {sendWhatsapp, toWhatsappNumber} from "@/services/messaging/whatsappService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {TWhatsappEvent, WHATSAPP_EVENTS} from "@/validationSchema/integrationSchema";

// Sample values in the same order the real messages use (see whatsappMessages.ts)
const SAMPLES: Partial<Record<TWhatsappEvent, {params: string[]; buttonUrlSuffix?: string}>> = {
	donorsAssignedRequester: {params: ["Test User", "TEST-REQUEST", "Jan Briddhi Foundation", "9365029730"]},
	donorAssigned: {params: ["Test Donor", "B+", "Test Hospital, Guwahati", "Jan Briddhi Foundation", "9365029730"]},
	proofReminder: {params: ["Test User", "TEST-REQUEST"], buttonUrlSuffix: "user/upload-proof"},
	requestFulfilled: {params: ["Test User", "TEST-REQUEST"], buttonUrlSuffix: "user/requests"},
	donationReceipt: {params: ["Test User", "₹10.00", "Jan Briddhi Foundation", "TEST-RECEIPT"], buttonUrlSuffix: "user/donations"},
	donationReceivedNgo: {params: ["Jan Briddhi Foundation", "₹10.00", "TEST-REQUEST"], buttonUrlSuffix: "ngo/donations"},
	newRequestNgo: {params: ["Jan Briddhi Foundation", "B+", "1", "Test Hospital, Guwahati"], buttonUrlSuffix: "ngo/requests"},
	donorSignupNgo: {params: ["Jan Briddhi Foundation", "Test Donor", "B+"], buttonUrlSuffix: "ngo/donors"},
	donorApproved: {params: ["Test Donor", "Jan Briddhi Foundation"], buttonUrlSuffix: "donor/dashboard"},
	certificateIssued: {params: ["Test Donor", "TEST-CERTIFICATE"], buttonUrlSuffix: "donor/certificates"},
	campReminder: {params: ["Test Donor", "Test Blood Donation Camp", "01 Jan 2027", "Guwahati"], buttonUrlSuffix: "donor/camps"},
	proofRejected: {params: ["Test User", "TEST-REQUEST", "This is a test message"]},
	donorAsk: {params: ["Test Donor", "Jan Briddhi Foundation", "B+", "Test Hospital, Guwahati", "1 Jan, 11:30 AM"], buttonUrlSuffix: "respond/test"},
};

const testSchema = z.object({
	to: z.string().trim().refine((value) => !!toWhatsappNumber(value), "Enter a valid Indian mobile number"),
	event: z.enum(WHATSAPP_EVENTS.map((event) => event.key) as [TWhatsappEvent, ...TWhatsappEvent[]]).optional(),
});

// Without an event: Meta's pre-approved "hello_world" template (available on every new WhatsApp Business account).
// With an event: that event's approved NearBlood template, filled with sample values.
export async function POST(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("settings");
		if (error) return response;

		const validationResult = testSchema.safeParse(await req.json());
		if (!validationResult.success) {
			return NextResponse.json({error: validationResult.error.errors[0]?.message ?? "Invalid number"}, {status: 400});
		}
		const {to, event} = validationResult.data;

		if (!event) {
			await sendWhatsapp({to, event: "test", params: [], templateOverride: "hello_world", languageOverride: "en_US", relatedType: "Test"}, {throwOnError: true});
			return NextResponse.json({success: true}, {status: 200});
		}

		const sample = SAMPLES[event];
		const {config} = await getIntegration("whatsapp");
		const template = config.templates[event];
		if (!sample) return NextResponse.json({error: "This message can't be sent as a test"}, {status: 400});
		if (!template) return NextResponse.json({error: "Enter the approved template name for this message first"}, {status: 400});

		const sent = await sendWhatsapp({to, event: "test", params: sample.params, buttonUrlSuffix: sample.buttonUrlSuffix, templateOverride: template, relatedType: "Test"}, {throwOnError: true});
		if (!sent) return NextResponse.json({error: "Meta did not accept the message. See Logs for the reason."}, {status: 502});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
