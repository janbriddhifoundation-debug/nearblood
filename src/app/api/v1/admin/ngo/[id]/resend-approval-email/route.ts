import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {emailNgoApproved} from "@/services/messaging/emails";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Sends the "your NGO is approved" email again (e.g. it was missed or went to spam). Waits for the result.
export async function POST(_req: NextRequest, {params}: {params: Promise<{id: string}>}) {
	try {
		const {error, response, user} = await requireAdmin("ngos");
		if (error) return response;

		const {id} = await params;
		const ngo = await prisma.organisation.findUnique({where: {id}, select: {name: true, approvedAt: true, user: {select: {email: true}}}});
		if (!ngo) return NextResponse.json({error: "NGO not found"}, {status: 404});
		if (!ngo.approvedAt) return NextResponse.json({error: "This NGO isn't approved yet. Approve it first; the email is sent automatically."}, {status: 400});
		if (!ngo.user.email) return NextResponse.json({error: "This NGO's account has no email address"}, {status: 400});

		await emailNgoApproved(id, {throwOnError: true});
		await logAudit(user, {action: "NGO_APPROVAL_EMAIL_RESENT", entityType: "Organisation", entityId: id, summary: `Resent approval email to ${ngo.name ?? id}`});

		return NextResponse.json({success: true, sentTo: ngo.user.email});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
