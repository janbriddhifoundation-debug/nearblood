import {NextRequest, NextResponse} from "next/server";
import {safeEqual} from "@/utils/encryption";
import {processExpiredRequests, remindConfirmedDonors} from "@/services/requestLifecycleService";

// Every hour, called by the server's cron like the daily job (see doc/DEPLOY.md). Safe to call more often: nothing is sent twice.
export async function GET(req: NextRequest) {
	const secret = process.env.CRON_SECRET;
	if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
		return NextResponse.json({error: "Unauthorized"}, {status: 401});
	}

	try {
		const expiry = await processExpiredRequests();
		const donationReminders = await remindConfirmedDonors();
		return NextResponse.json({success: true, ...expiry, donationReminders}, {status: 200});
	} catch (error) {
		console.error("Hourly cron failed:", error);
		return NextResponse.json({success: false}, {status: 500});
	}
}
