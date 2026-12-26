import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {isOpenRequest} from "@/data/RequestStatus";
import {getLatestActivity} from "@/services/ngoRequestService";
import {notifyOrganisation} from "@/services/notificationService";
import {recordRequestEvent} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {emailDonorAccepted} from "@/services/messaging/requestEmails";
import {donorAnswerSchema} from "@/validationSchema/donorAskSchema";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{token: string}>};

// A donor answers "Can you donate?" from the emailed link. The token is the permission, so no sign-in.
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		if (!rateLimit(`donor-response:${clientIp(req.headers)}`, 30, 10 * 60 * 1000)) {
			return NextResponse.json({error: "Too many tries. Please wait a few minutes."}, {status: 429});
		}
		const validationResult = donorAnswerSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: "Please choose an answer"}, {status: 400});

		const {token} = await params;
		const {answer, pauseRequests} = validationResult.data;
		const ask = await prisma.donorAsk.findUnique({where: {token}, select: {id: true, status: true, requestId: true, donorId: true, organisationId: true, Donor: {select: {name: true, bloodGroup: true}}}});
		if (!ask) return NextResponse.json({error: "This link is no longer active"}, {status: 404});

		if (!isOpenRequest(await getLatestActivity(ask.requestId))) return NextResponse.json({error: "This request is already closed. Thank you for being ready to help."}, {status: 409});
		const confirmed = await prisma.requestDonors.count({where: {requestId: ask.requestId, donorId: ask.donorId}});
		if (confirmed) return NextResponse.json({error: "Your NGO has already confirmed you. If you can't make it, please tell them directly."}, {status: 409});

		const status = answer === "yes" ? "ACCEPTED" : "DECLINED";
		// Changes only once, so a double tap doesn't alert the NGO twice
		const {count} = await prisma.donorAsk.updateMany({where: {id: ask.id, status: {not: status}}, data: {status, respondedAt: new Date()}});
		if (answer === "no" && pauseRequests) await prisma.donor.update({where: {id: ask.donorId}, data: {isAvailable: false}});

		if (count) await recordRequestEvent({requestId: ask.requestId, type: answer === "yes" ? "DONOR_ACCEPTED" : "DONOR_DECLINED", actor: {type: "DONOR"}, organisationId: ask.organisationId, donorId: ask.donorId});
		if (count && answer === "yes") {
			await notifyOrganisation(ask.organisationId, {type: "DONOR_ACCEPTED", title: `${ask.Donor.name ?? "A donor"} (${ask.Donor.bloodGroup ?? "-"}) can donate`, message: `For request ${ask.requestId}. Call them, then confirm.`, link: "/ngo/requests", requestId: ask.requestId});
			runInBackground(() => emailDonorAccepted(ask.id));
		} else if (count && ask.status === "ACCEPTED") {
			await notifyOrganisation(ask.organisationId, {type: "DONOR_DECLINED", title: `${ask.Donor.name ?? "A donor"} can't donate after all`, message: `For request ${ask.requestId}. Please choose another donor.`, link: "/ngo/requests", requestId: ask.requestId});
		}

		return NextResponse.json({success: true, status}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
