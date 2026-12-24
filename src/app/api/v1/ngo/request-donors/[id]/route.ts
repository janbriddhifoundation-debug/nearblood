import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getLatestActivity} from "@/services/ngoRequestService";
import {logAudit} from "@/services/auditService";
import {donatedSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// After the request is closed: did this donor give blood? Certificates are only issued to those who did.
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const validationResult = donatedSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Say if the donor gave blood"}, {status: 400});

		const {id} = await params;
		const row = await prisma.requestDonors.findFirst({where: {id, organisationId: user.organisationId}, select: {requestId: true, Donor: {select: {name: true}}, DonationCertificate: {select: {id: true}}}});
		if (!row?.requestId) return NextResponse.json({error: "Donor not found on this request"}, {status: 404});
		if (row.DonationCertificate) return NextResponse.json({error: "A certificate was already issued for this donation"}, {status: 409});
		if ((await getLatestActivity(row.requestId)) !== "REQUEST_CLOSED") return NextResponse.json({error: "Upload the donation proof first"}, {status: 409});

		const {donated} = validationResult.data;
		await prisma.requestDonors.update({where: {id}, data: {donated, updatedAt: new Date()}});
		await logAudit(user, {action: "DONATION_MARKED", entityType: "RequestDonors", entityId: id, summary: `${row.Donor?.name ?? "Donor"} on request ${row.requestId}: ${donated === null ? "not said yet" : donated ? "donated" : "didn't donate"}`});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
