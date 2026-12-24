import {NextRequest, NextResponse} from "next/server";
import {getActiveUser} from "@/services/userService";
import {getNgoIdsNear} from "@/services/requestCoverageService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Request form: how many NGOs work near the chosen hospital (0 = tell the requester before they send)
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await getActiveUser();
		if (error) return response;

		const lat = req.nextUrl.searchParams.get("lat");
		const lon = req.nextUrl.searchParams.get("lon");
		const latitude = Number(lat);
		const longitude = Number(lon);
		if (!lat || !lon || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
			return NextResponse.json({error: "Choose the hospital location"}, {status: 400});
		}

		const ngoIds = await getNgoIdsNear(latitude, longitude);
		return NextResponse.json({success: true, ngos: ngoIds.length}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
