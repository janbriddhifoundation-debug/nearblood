import {NextRequest, NextResponse} from "next/server";
import {requireAdmin} from "@/services/userService";
import {countRequestsNeedingAttention, listMonitoredRequests} from "@/services/requestMonitorService";
import {requestListSchema} from "@/validationSchema/requestMonitorSchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Every blood request with how far it got, newest first. attention=1: only those our team should look at.
export async function GET(req: NextRequest) {
	try {
		const {error, response, user} = await requireAdmin("requests");
		if (error) return response;

		const {page, pageSize, status, bloodGroup, search, attention, mine} = requestListSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
		const [{data, total}, attentionCount] = await Promise.all([
			listMonitoredRequests({page, pageSize, status, bloodGroup, search, attentionOnly: attention === "1", assignedToId: mine === "1" ? user.id : undefined}),
			countRequestsNeedingAttention(),
		]);

		return NextResponse.json({success: true, data, attentionCount, pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)}}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
