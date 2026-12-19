import {NextRequest, NextResponse} from "next/server";
import {notifyAdmins} from "@/services/notificationService";
import {getPlatformSettings} from "@/services/settingsService";
import {runInBackground} from "@/services/messaging/background";
import {emailContactMessage} from "@/services/messaging/emails";
import {contactSchema} from "@/validationSchema/contactSchema";
import {OPERATOR} from "@/data/Operator";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Contact form on /contact. No sign-in; goes to the support inbox (reply-to the visitor) and the admins' bell. Rate limited per IP.
export async function POST(req: NextRequest) {
	try {
		if (!rateLimit(`contact:${clientIp(req.headers)}`, 5, 60 * 60 * 1000)) {
			return NextResponse.json({error: "Too many messages from this network. Please email us instead."}, {status: 429});
		}

		const validationResult = contactSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {website, ...contact} = validationResult.data;
		// Honeypot filled in: a bot. Pretend it worked.
		if (website) return NextResponse.json({success: true}, {status: 201});

		const settings = await getPlatformSettings();
		runInBackground(() => emailContactMessage(contact, settings.supportEmail || OPERATOR.supportEmail));
		await notifyAdmins({type: "CONTACT_MESSAGE", title: `Contact form: ${contact.topic}`, message: `${contact.name} (${contact.email}) wrote in. The message is in the support inbox.`});

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
