import {prisma} from "../../../prisma/prisma";
import {notifyUsers} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailRequestFulfilled} from "@/services/messaging/emails";

// A request was closed (proof uploaded by the NGO or the requester): tell the requester and invite them to thank the NGO.
export async function notifyRequestFulfilled(requestId: string) {
	try {
		const request = await prisma.request.findUnique({where: {id: requestId}, select: {id: true, userId: true}});
		if (!request) return;

		await notifyUsers([request.userId], {
			type: "REQUEST_FULFILLED",
			title: "Your blood request is fulfilled",
			message: "Thank you for using NearBlood. You can thank the NGO that found your donors.",
			link: `/user/request/${request.id}/donate`,
		});
		runInBackground(() => emailRequestFulfilled(request.id));
	} catch (error) {
		console.error("notifyRequestFulfilled failed:", error);
	}
}
