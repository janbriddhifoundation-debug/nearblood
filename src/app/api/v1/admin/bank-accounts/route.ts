import {NextRequest, NextResponse} from "next/server";
import {BankAccountStatus, Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// NGO payout bank accounts (account numbers masked), for verification
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("payments");
		if (error) return response;

		const status = req.nextUrl.searchParams.get("status");
		const where: Prisma.OrganisationBankAccountWhereInput = {};
		if (status && Object.values(BankAccountStatus).includes(status as BankAccountStatus)) where.status = status as BankAccountStatus;

		const [accounts, counts, ngosWithout] = await Promise.all([
			prisma.organisationBankAccount.findMany({
				where,
				orderBy: {updatedAt: "desc"},
				select: {
					id: true,
					accountHolderName: true,
					accountNumberLast4: true,
					ifsc: true,
					bankName: true,
					branchName: true,
					upiId: true,
					pan: true,
					reg80GNumber: true,
					reg80GValidTill: true,
					cancelledChequeFilekey: true,
					status: true,
					reviewNote: true,
					verifiedAt: true,
					updatedAt: true,
					Organisation: {select: {id: true, name: true, regNo: true}},
				},
			}),
			prisma.organisationBankAccount.groupBy({by: ["status"], _count: {_all: true}}),
			prisma.organisation.count({where: {approvedAt: {not: null}, BankAccount: null}}),
		]);

		return NextResponse.json(
			{
				success: true,
				data: accounts.map(({cancelledChequeFilekey, ...account}) => ({...account, chequeUrl: `/api/s3/ngo-bank-docs/${cancelledChequeFilekey}`})),
				counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
				approvedNgosWithoutBank: ngosWithout,
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
