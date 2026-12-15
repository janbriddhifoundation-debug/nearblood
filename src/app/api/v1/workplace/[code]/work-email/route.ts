import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {createWorkEmailCode} from "@/services/companyService";
import {emailWorkEmailCode} from "@/services/messaging/emails";
import {workEmailSendSchema} from "@/validationSchema/companySchema";
import {emailDomainOf} from "@/data/Company";
import {isPersonalRole} from "@/utils/roleRoutes";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{code: string}>};

// Send a 6-digit code to the employee's work email (companies that require one)
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!isPersonalRole(user.role)) return NextResponse.json({error: "Please sign in with your personal account to join as a donor"}, {status: 403});

		const {code} = await params;
		const company = await prisma.company.findFirst({where: {inviteCode: code, approvedAt: {not: null}}, select: {id: true, name: true, emailDomains: true}});
		if (!company) return NextResponse.json({error: "This invite link isn't active"}, {status: 404});

		const validationResult = workEmailSendSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}
		const email = validationResult.data.email.toLowerCase();
		if (!company.emailDomains.includes(emailDomainOf(email))) {
			return NextResponse.json({error: `Use your ${company.name} email (${company.emailDomains.map((domain) => `@${domain}`).join(" or ")})`}, {status: 400});
		}

		const created = await createWorkEmailCode(user.id, company.id, email);
		if ("error" in created) return NextResponse.json({error: created.error}, {status: 429});

		try {
			await emailWorkEmailCode(email, company.name, created.code);
		} catch {
			return NextResponse.json({error: "We couldn't send the email right now. Please try again in a few minutes."}, {status: 502});
		}
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
