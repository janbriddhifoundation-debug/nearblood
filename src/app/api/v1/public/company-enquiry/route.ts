import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {notifyAdmins} from "@/services/notificationService";
import {getPlatformSettings} from "@/services/settingsService";
import {runInBackground} from "@/services/messaging/background";
import {emailCompanyEnquiry} from "@/services/messaging/emails";
import {companyEnquirySchema} from "@/validationSchema/companySchema";
import {enquiryKindLabel} from "@/data/Company";
import {OPERATOR} from "@/data/Operator";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

// "Talk to us" form on /for-companies. No sign-in; rate limited per IP.
export async function POST(req: NextRequest) {
	try {
		if (!rateLimit(`company-enquiry:${clientIp(req.headers)}`, 5, 60 * 60 * 1000)) {
			return NextResponse.json({error: "Too many messages from this network. Please email us instead."}, {status: 429});
		}

		const validationResult = companyEnquirySchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {website, kind, phone, city, message, ...contact} = validationResult.data;
		// Honeypot filled in: a bot. Pretend it worked.
		if (website) return NextResponse.json({success: true}, {status: 201});

		const enquiry = await prisma.companyEnquiry.create({
			data: {...contact, kind: kind as "PROGRAMME" | "CSR" | "DONATION" | "CAMP" | "OTHER", phone: phone || null, city: city || null, message: message || null},
		});

		const settings = await getPlatformSettings();
		runInBackground(() => emailCompanyEnquiry(enquiry.id, settings.supportEmail || OPERATOR.supportEmail));
		await notifyAdmins({type: "COMPANY_ENQUIRY", title: `${contact.companyName}: ${enquiryKindLabel(kind)}`, message: `${contact.name} (${contact.email}) sent an enquiry.`, link: "/admin/company-management?tab=enquiries"});

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
