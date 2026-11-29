import {NextResponse} from "next/server";
import {getPublicSettings} from "@/services/settingsService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Settings the public site needs (e.g. whether blood requests are open). No sign-in required.
export async function GET() {
	try {
		return NextResponse.json({success: true, settings: await getPublicSettings()}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
