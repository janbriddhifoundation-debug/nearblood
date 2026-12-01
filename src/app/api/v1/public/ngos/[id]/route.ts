import {NextRequest, NextResponse} from "next/server";
import {getPublicNgo} from "@/services/publicNgoService";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RouteParams = {params: Promise<{id: string}>};

// Basic public card for one approved NGO (used by the "join as a donor" invite flow). No sign-in required.
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {id} = await params;
		const ngo = await getPublicNgo(id);

		if (!ngo) {
			return NextResponse.json({error: "NGO not found"}, {status: 404});
		}

		return NextResponse.json({success: true, ngo: {id: ngo.id, name: ngo.name, logoUrl: ngo.logoUrl, areas: ngo.areas.slice(0, 3)}}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
