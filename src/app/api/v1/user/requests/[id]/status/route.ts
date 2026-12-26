import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {cancelRequest, changeRequestDate} from "@/services/requestStatusService";
import {requestStatusSchema} from "@/validationSchema/donorAskSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// The requester picks a new date (also reopens an expired or closed request) or closes the request without a donation
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = requestStatusSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const request = await prisma.request.findFirst({where: {id, userId: user.id}, select: {id: true}});
		if (!request) return NextResponse.json({error: "Request not found"}, {status: 404});

		const body = validationResult.data;
		const actor = {type: "REQUESTER" as const, id: user.id};
		const problem = body.action === "new_date" ? await changeRequestDate(id, new Date(body.requirementDate), actor) : await cancelRequest(id, body.reason, actor);
		if (problem) return NextResponse.json({error: problem}, {status: 409});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
