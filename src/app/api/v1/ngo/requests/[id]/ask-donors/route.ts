import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {createAskToken, getDonorOptions, getNgoRequest} from "@/services/ngoRequestService";
import {notifyDonors} from "@/services/notificationService";
import {recordRequestEvents} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {emailDonorAsk} from "@/services/messaging/requestEmails";
import {waDonorAsk} from "@/services/messaging/whatsappMessages";
import {askDonorsSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// Ask donors "Can you donate?" by email. Each gets a private link to answer; nothing is confirmed until the NGO says so.
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		const organisationId = user.organisationId;

		const validationResult = askDonorsSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const found = await getNgoRequest(id, organisationId, {openOnly: true});
		if (found.error) return found.response;

		const wanted = new Set(validationResult.data.donorIds);
		// Never ask someone who isn't free, can't safely give yet, has the wrong group, or was already asked
		const donors = (await getDonorOptions(found.request, organisationId)).filter((donor) => wanted.has(donor.id) && donor.matches && donor.isAvailable && !donor.tooSoonUntil && donor.hasEmail && !donor.confirmed && !donor.askStatus);
		if (!donors.length) return NextResponse.json({error: "None of these donors can be asked. They may already have been asked, or can't donate now."}, {status: 400});

		await prisma.donorAsk.createMany({data: donors.map((donor) => ({requestId: id, donorId: donor.id, organisationId, token: createAskToken()})), skipDuplicates: true});
		const asks = await prisma.donorAsk.findMany({where: {requestId: id, donorId: {in: donors.map((donor) => donor.id)}}, select: {id: true, donorId: true, token: true}});

		await recordRequestEvents(asks.map((ask) => ({requestId: id, type: "DONOR_ASKED", actor: {type: "NGO", id: user.id}, organisationId, donorId: ask.donorId})));
		await Promise.all(
			asks.map((ask) => notifyDonors([ask.donorId], {type: "DONOR_ASK", title: `Can you donate? ${found.request.bloodGroup ?? ""} blood needed`, message: `At ${found.request.hospital ?? "a hospital"}. Please tell your NGO if you can.`, link: `/respond/${ask.token}`, requestId: id})),
		);
		runInBackground(async () => {
			for (const ask of asks) {
				await emailDonorAsk(ask.id);
				await waDonorAsk(ask.id);
			}
		});

		return NextResponse.json({success: true, asked: asks.length}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
