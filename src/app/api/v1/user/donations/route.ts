import {NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// The signed-in requester's donations (paid, refunded and attempts that failed)
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const donations = await prisma.donation.findMany({
			where: {userId: user.id, status: {in: ["SUCCESS", "REFUNDED", "FAILED"]}},
			orderBy: {createdAt: "desc"},
			select: {id: true, receiptNumber: true, requestId: true, amountPaise: true, totalPaise: true, status: true, paidAt: true, createdAt: true, Organisation: {select: {name: true}}},
		});

		return NextResponse.json({success: true, data: donations}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
