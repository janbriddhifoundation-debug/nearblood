import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {DonationStatus, PaymentGateway, Prisma} from "@prisma/client";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getDonationTotals} from "@/services/payments/payoutService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Admin: every donation with the full money breakdown, plus platform totals
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("payments");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 100);
		const status = searchParams.get("status");
		const gateway = searchParams.get("gateway");
		const organisationId = searchParams.get("organisationId");
		const search = searchParams.get("search")?.trim();
		const from = searchParams.get("from");
		const to = searchParams.get("to");

		const where: Prisma.DonationWhereInput = {status: {not: "CREATED"}};
		if (status && Object.values(DonationStatus).includes(status as DonationStatus)) where.status = status as DonationStatus;
		if (gateway && Object.values(PaymentGateway).includes(gateway as PaymentGateway)) where.gateway = gateway as PaymentGateway;
		if (organisationId) where.organisationId = organisationId;
		if (search) {
			where.OR = [{receiptNumber: {contains: search, mode: "insensitive"}}, {requestId: {contains: search, mode: "insensitive"}}, {payerEmail: {contains: search, mode: "insensitive"}}, {gatewayPaymentId: {contains: search, mode: "insensitive"}}];
		}
		if (from || to) {
			where.createdAt = {...(from ? {gte: dayjs(from).startOf("day").toDate()} : {}), ...(to ? {lte: dayjs(to).endOf("day").toDate()} : {})};
		}

		const [donations, total, totals, organisations] = await Promise.all([
			prisma.donation.findMany({
				where,
				orderBy: {createdAt: "desc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					receiptNumber: true,
					requestId: true,
					payerName: true,
					payerEmail: true,
					amountPaise: true,
					processingFeePaise: true,
					totalPaise: true,
					platformFeePaise: true,
					ngoAmountPaise: true,
					gatewayFeePaise: true,
					gateway: true,
					gatewayPaymentId: true,
					status: true,
					failureReason: true,
					paidAt: true,
					createdAt: true,
					refundReference: true,
					Organisation: {select: {id: true, name: true}},
					Payout: {select: {utr: true, paidOn: true}},
				},
			}),
			prisma.donation.count({where}),
			getDonationTotals(),
			prisma.organisation.findMany({where: {approvedAt: {not: null}}, select: {id: true, name: true}, orderBy: {name: "asc"}}),
		]);

		return NextResponse.json({success: true, data: donations, pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)}, totals, organisations}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
