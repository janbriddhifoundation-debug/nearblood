import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {requireRole} from "@/services/userService";
import {notifyAdmins} from "@/services/notificationService";
import {getPlatformSettings} from "@/services/settingsService";
import {runInBackground} from "@/services/messaging/background";
import {emailCompanyEnquiry} from "@/services/messaging/emails";
import {enquiryKindLabel} from "@/data/Company";
import {OPERATOR} from "@/data/Operator";
import {getErrorMessage} from "@/utils/getErrorMessage";

const dashboardEnquirySchema = z.object({
	kind: z.enum(["CAMP", "CSR", "DONATION", "OTHER"]),
	city: z.string().trim().max(80).optional().or(z.literal("")),
	message: z.string().trim().min(5, "Tell us a little more").max(1000),
});

// Camp / CSR / donation requests the company has sent from its dashboard
export async function GET() {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		if (!user.companyId) return NextResponse.json({error: "Your company isn't approved yet"}, {status: 403});
		const enquiries = await prisma.companyEnquiry.findMany({where: {companyId: user.companyId}, orderBy: {createdAt: "desc"}, take: 50, select: {id: true, kind: true, status: true, city: true, message: true, createdAt: true}});
		return NextResponse.json({success: true, data: enquiries}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		if (!user.companyId) return NextResponse.json({error: "Your company isn't approved yet"}, {status: 403});

		const validationResult = dashboardEnquirySchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const company = await prisma.company.findUnique({where: {id: user.companyId}, select: {name: true, contactName: true, contactEmail: true, contactPhone: true}});
		if (!company) return NextResponse.json({error: "Company not found"}, {status: 404});

		const {kind, city, message} = validationResult.data;
		const enquiry = await prisma.companyEnquiry.create({
			data: {kind, companyId: user.companyId, name: company.contactName, companyName: company.name, email: company.contactEmail, phone: company.contactPhone, city: city || null, message},
		});

		const settings = await getPlatformSettings();
		runInBackground(() => emailCompanyEnquiry(enquiry.id, settings.supportEmail || OPERATOR.supportEmail));
		await notifyAdmins({type: "COMPANY_ENQUIRY", title: `${company.name}: ${enquiryKindLabel(kind)}`, message: message.slice(0, 140), link: "/admin/company-management?tab=enquiries"});

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
