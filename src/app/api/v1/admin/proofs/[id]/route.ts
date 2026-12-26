import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {notifyOrganisation, notifyUsers} from "@/services/notificationService";
import {recordRequestEvent} from "@/services/requestEventService";
import {runInBackground} from "@/services/messaging/background";
import {waProofRejected} from "@/services/messaging/whatsappMessages";
import {emailProofRejected} from "@/services/messaging/requestEmails";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {proofReviewSchema} from "@/validationSchema/adminSchema";

type RouteParams = {params: Promise<{id: string}>};

// Mark a proof verified or rejected. Rejection tells the requester and the NGOs on the request;
// any certificates issued for it can then be revoked on the Certificates page.
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("proofs");
		if (error) return response;

		const validationResult = proofReviewSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const {reviewStatus, reviewNote} = validationResult.data;

		const proof = await prisma.donationProof.findUnique({
			where: {id},
			select: {id: true, requestId: true, Request: {select: {userId: true, RequestDonors: {select: {organisationId: true}}}}},
		});

		if (!proof) {
			return NextResponse.json({error: "Proof not found"}, {status: 404});
		}

		await prisma.donationProof.update({
			where: {id},
			data: {reviewStatus, reviewNote: reviewNote || null, reviewedAt: new Date(), reviewedById: user.id},
		});

		await logAudit(user, {
			action: reviewStatus === "VERIFIED" ? "PROOF_VERIFIED" : "PROOF_REJECTED",
			entityType: "DonationProof",
			entityId: id,
			summary: `Proof for request ${proof.requestId} ${reviewStatus.toLowerCase()}${reviewNote ? `: ${reviewNote}` : ""}`,
		});

		await recordRequestEvent({requestId: proof.requestId, type: reviewStatus === "VERIFIED" ? "PROOF_VERIFIED" : "PROOF_REJECTED", actor: {type: "ADMIN", id: user.id}, detail: reviewNote ? {note: reviewNote} : undefined});

		if (reviewStatus === "REJECTED") {
			const notification = {
				type: "PROOF_REJECTED",
				title: `Donation proof rejected for request ${proof.requestId}`,
				message: `${reviewNote ? `${reviewNote}. ` : ""}Please upload a new proof.`,
				requestId: proof.requestId,
			};
			await notifyUsers([proof.Request.userId], {...notification, link: `/user/upload-proof?request=${proof.requestId}`});
			const organisationIds = [...new Set(proof.Request.RequestDonors.map((rd) => rd.organisationId).filter((value): value is string => !!value))];
			await Promise.all(organisationIds.map((organisationId) => notifyOrganisation(organisationId, {...notification, link: "/ngo/donation-verification"})));
			runInBackground(() => waProofRejected(proof.requestId, reviewNote ?? "Please contact NearBlood support", organisationIds));
			runInBackground(() => emailProofRejected(proof.requestId, reviewNote ?? "The proof couldn't be checked", organisationIds));
		}

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
