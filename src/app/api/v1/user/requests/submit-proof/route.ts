import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {saveDonationProof} from "@/services/proofService";
import {notifyOrganisation} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailProofUploadedNgo} from "@/services/messaging/requestEmails";
import {proofUploadSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

// The requester uploads the donation proof, which closes the request
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = proofUploadSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: validationResult.error.issues[0].message}, {status: 400});
		const {requestId, fileNames, feedback} = validationResult.data;

		const request = await prisma.request.findFirst({where: {id: requestId, userId: user.id}, select: {id: true, hospital: true}});
		if (!request) return NextResponse.json({error: "Request not found or you do not have permission to access it."}, {status: 404});

		const saved = await saveDonationProof({requestId, fileNames, feedback, userId: user.id});
		if (saved.error !== null) return NextResponse.json({error: saved.error}, {status: 409});

		if (saved.closedNow) {
			const ngos = await prisma.requestDonors.findMany({where: {requestId}, distinct: ["organisationId"], select: {organisationId: true}});
			const ngoIds = ngos.map((row) => row.organisationId).filter((id): id is string => !!id);
			await Promise.all(ngoIds.map((id) => notifyOrganisation(id, {type: "PROOF_UPLOADED", title: `Donation proof uploaded for ${requestId}`, message: "Mark which donors gave blood, then issue their certificates.", link: "/ngo/certificate-management", requestId})));
			runInBackground(async () => {
				for (const id of ngoIds) await emailProofUploadedNgo(requestId, id);
			});
		}

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
