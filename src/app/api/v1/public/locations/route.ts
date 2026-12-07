import {NextRequest, NextResponse} from "next/server";
import {searchLocations} from "@/services/locationSearchService";
import {clientIp, rateLimit} from "@/utils/rateLimit";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Place search for the home page quick request form (signed-out visitors). Rate limited per IP: each call costs a LocationIQ request.
export async function GET(req: NextRequest) {
	try {
		const query = req.nextUrl.searchParams.get("query")?.trim();
		if (!query || query.length < 3 || query.length > 120) {
			return NextResponse.json({error: "Type at least 3 letters"}, {status: 400});
		}
		if (!rateLimit(`locations:${clientIp(req.headers)}`, 40, 10 * 60 * 1000)) {
			return NextResponse.json({error: "Too many searches. Please wait a few minutes."}, {status: 429});
		}

		return NextResponse.json({success: true, locations: await searchLocations(query)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
