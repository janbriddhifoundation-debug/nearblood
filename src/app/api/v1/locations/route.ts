import {NextRequest, NextResponse} from "next/server";
import {getActiveUser} from "@/services/userService";
import {searchLocations} from "@/services/locationSearchService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Place search for signed-in forms (NGO regions, request form, camps)
export async function GET(request: NextRequest) {
	try {
		const {error, response} = await getActiveUser();
		if (error) return response;

		const query = request.nextUrl.searchParams.get("query")?.trim();
		if (!query) {
			return NextResponse.json({error: "Query parameter is required"}, {status: 400});
		}

		return NextResponse.json({success: true, locations: await searchLocations(query)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
