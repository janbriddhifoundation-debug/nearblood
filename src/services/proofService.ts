import {prisma} from "../../prisma/prisma";
import {getLatestActivity} from "@/services/ngoRequestService";
import {notifyAdmins} from "@/services/notificationService";
import {recordRequestEvent} from "@/services/requestEventService";

type TSaveProofResult = {error: string; closedNow?: undefined} | {error: null; closedNow: boolean};

// Saves donation proof and closes the request. Needs a confirmed donor; a second proof is only taken when the first was rejected.
export async function saveDonationProof({requestId, fileNames, feedback, userId, organisationId}: {requestId: string; fileNames: string[]; feedback?: string | null; userId: string; organisationId?: string}): Promise<TSaveProofResult> {
	const [status, donors, proofs] = await Promise.all([
		getLatestActivity(requestId),
		prisma.requestDonors.count({where: {requestId}}),
		prisma.donationProof.findMany({where: {requestId}, select: {reviewStatus: true}}),
	]);

	const replacing = status === "REQUEST_CLOSED" && proofs.length > 0 && proofs.every((proof) => proof.reviewStatus === "REJECTED");
	if (!replacing) {
		if (status === "REQUEST_CLOSED" || proofs.length) return {error: "Donation proof is already uploaded for this request."};
		if (status !== "DONORS_ASSIGNED" || !donors) return {error: "Proof can be uploaded once the NGO has confirmed a donor for this request."};
	}

	const uploaded = await prisma.upload.count({where: {userId, filekey: {in: fileNames}}});
	if (uploaded !== new Set(fileNames).size) return {error: "Please upload the photo again."};

	await prisma.$transaction([
		prisma.donationProof.createMany({data: fileNames.map((filekey) => ({requestId, filekey}))}),
		prisma.upload.updateMany({where: {userId, filekey: {in: fileNames}}, data: {type: "BLOOD_DONATION_PROOF"}}),
		...(feedback ? [prisma.request.update({where: {id: requestId}, data: {feedback}})] : []),
	]);

	// organisationId is only given when the NGO uploads it
	const actor = {type: organisationId ? ("NGO" as const) : ("REQUESTER" as const), id: userId};
	await recordRequestEvent({requestId, type: "PROOF_UPLOADED", actor, organisationId, detail: {files: fileNames.length, ...(replacing ? {replaced: true} : {})}});

	if (replacing) {
		await notifyAdmins({type: "PROOF_REPLACED", title: `New proof for ${requestId}`, message: "The rejected donation proof was replaced. Please check it.", link: "/admin/proof-verification", requestId});
		return {error: null, closedNow: false};
	}

	await prisma.requestActivity.create({data: {requestId, activity: "DONATION_PROOF_SUBMITTED"}});
	await prisma.requestActivity.create({data: {requestId, activity: "REQUEST_CLOSED"}});
	await recordRequestEvent({requestId, type: "FULFILLED"});
	return {error: null, closedNow: true};
}
