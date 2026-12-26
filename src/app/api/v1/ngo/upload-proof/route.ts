import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {saveDonationProof} from "@/services/proofService";
import {notifyRequestFulfilled} from "@/services/messaging/requestMessages";
import {proofUploadSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

// An NGO with a donor on the request uploads the donation proof, which closes the request
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const validationResult = proofUploadSchema.safeParse(await req.json());
		if (!validationResult.success) return NextResponse.json({error: validationResult.error.issues[0].message}, {status: 400});
		const {requestId, fileNames, feedback} = validationResult.data;

		const helping = await prisma.requestDonors.count({where: {requestId, organisationId: user.organisationId}});
		if (!helping) return NextResponse.json({error: "You do not have permission to upload proof for this request."}, {status: 403});

		const saved = await saveDonationProof({requestId, fileNames, feedback, userId: user.id, organisationId: user.organisationId});
		if (saved.error !== null) return NextResponse.json({error: saved.error}, {status: 409});

		// Requester's next step: thank the NGO (in-app now; email/WhatsApp when configured)
		if (saved.closedNow) await notifyRequestFulfilled(requestId);

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
