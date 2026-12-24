import {NextRequest, NextResponse} from "next/server";
import {getActiveUser} from "@/services/userService";
import {getDonorOptions, getNgoRequest} from "@/services/ngoRequestService";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// The NGO's donors for one request: who matches, who can donate now, who was asked and what they said
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!user.organisationId) return NextResponse.json({error: "Unauthorized request"}, {status: 403});

		const {id} = await params;
		const found = await getNgoRequest(id, user.organisationId);
		if (found.error) return found.response;

		return NextResponse.json({success: true, status: found.status, donors: await getDonorOptions(found.request, user.organisationId)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
