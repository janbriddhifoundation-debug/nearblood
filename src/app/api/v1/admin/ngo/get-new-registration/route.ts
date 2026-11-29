import {getActiveUser} from "@/services/userService";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {NextResponse} from "next/server";

export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!hasAdminPermission(user, "ngos")) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}
