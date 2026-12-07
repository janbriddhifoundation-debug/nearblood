import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {assignDonorsSchema} from "@/validationSchema/NgoSchema";
import {ValidationError} from "yup";
import * as Sentry from "@sentry/nextjs";
import {createRequestActivity} from "@/services/requestActivityService";
import {notifyDonors, notifyUsers} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {waDonorsAssigned} from "@/services/messaging/whatsappMessages";

// Assign donor to request
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!!!user?.organisationId) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		// const user = {
		// 	organisationId: "cmc8rso8f000pniv8622ibasj",
		// };

		const parsedData = await req.json(); // donorIds, requestId

		try {
			await assignDonorsSchema.validate(parsedData, {abortEarly: false});
		} catch (error: unknown) {
			if (error instanceof ValidationError) {
				const errors = error.inner.reduce((acc: Record<string, string>, err) => {
					if (err.path) acc[err.path] = err.message;
					return acc;
				}, {});
				return NextResponse.json({error: "Validation failed", details: errors}, {status: 400});
			}
			throw error;
		}

		// Only this NGO's approved donors can be assigned
		const assignableCount = await prisma.donor.count({
			where: {id: {in: parsedData.donorIds}, organisationId: user.organisationId, status: "APPROVED"},
		});

		if (assignableCount !== parsedData.donorIds.length) {
			return NextResponse.json({error: "Some selected donors are not approved donors of your organisation"}, {status: 400});
		}

		await prisma.requestDonors.createMany({
			data: parsedData.donorIds.map((donorId: string) => ({
				donorId,
				requestId: parsedData.requestId,
				organisationId: user.organisationId,
				createdAt: new Date(),
				updatedAt: new Date(),
			})),
		});

		const {error: activityError, response: activityResponse} = await createRequestActivity({requestId: parsedData.requestId, activity: "DONORS_ASSIGNED"});
		if (activityError) return activityResponse;

		runInBackground(() => waDonorsAssigned(parsedData.requestId, parsedData.donorIds, user.organisationId!));

		await notifyDonors(parsedData.donorIds, {
			type: "DONOR_ASSIGNED",
			title: "You've been called to donate",
			message: "Your NGO assigned you to a blood request. They will contact you with the details.",
			link: "/donor/donations",
		});

		// The requester hears even when WhatsApp is off
		const request = await prisma.request.findUnique({where: {id: parsedData.requestId}, select: {userId: true, bloodGroup: true}});
		if (request?.userId) {
			const count = parsedData.donorIds.length;
			await notifyUsers([request.userId], {
				type: "DONORS_FOUND",
				title: `${count} ${request.bloodGroup ?? ""} donor${count > 1 ? "s" : ""} found for your request`,
				message: "The NGO has assigned donors and will contact you. After the donation, upload the proof so the donors get their certificates.",
				link: `/user/request/${parsedData.requestId}`,
			});
		}

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		console.error(error);
		Sentry.captureException(error);
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}
