import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import dayjs from "dayjs";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getNgoBalances} from "@/services/payments/payoutService";
import {logAudit} from "@/services/auditService";
import {notifyOrganisation} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailPayoutSent} from "@/services/messaging/emails";
import {getErrorMessage} from "@/utils/getErrorMessage";

const payoutSchema = z.object({
	organisationId: z.string().min(1),
	utr: z.string().trim().min(6, "Enter the bank transfer reference (UTR)").max(40),
	paidOn: z.string().refine((value) => dayjs(value).isValid() && !dayjs(value).isAfter(dayjs(), "day"), "Enter the date the money was sent"),
	note: z.string().trim().max(300).optional(),
	// The balance the admin saw; the payout is refused if it changed meanwhile (e.g. a new donation came in)
	expectedAmountPaise: z.number().int().positive(),
});

// Balances owed to each NGO, and payout history
export async function GET() {
	try {
		const {error, response} = await requireAdmin("payments");
		if (error) return response;

		const [balances, payouts] = await Promise.all([
			getNgoBalances(),
			prisma.ngoPayout.findMany({
				orderBy: {createdAt: "desc"},
				take: 100,
				select: {id: true, amountPaise: true, utr: true, paidOn: true, note: true, createdAt: true, Organisation: {select: {name: true}}, _count: {select: {Donations: true}}},
			}),
		]);

		const organisations = await prisma.organisation.findMany({
			where: {id: {in: balances.map((balance) => balance.organisationId)}},
			select: {id: true, name: true, BankAccount: {select: {id: true, status: true, accountHolderName: true, accountNumberLast4: true, ifsc: true, bankName: true, upiId: true}}},
		});
		const organisationById = new Map(organisations.map((organisation) => [organisation.id, organisation]));

		return NextResponse.json(
			{
				success: true,
				balances: balances
					.filter((balance) => balance.duePaise > 0)
					.map((balance) => ({...balance, organisation: organisationById.get(balance.organisationId) ?? null}))
					.sort((a, b) => b.duePaise - a.duePaise),
				payouts: payouts.map(({_count, ...payout}) => ({...payout, donationCount: _count.Donations})),
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Record a bank transfer to an NGO. It settles every unpaid successful donation of that NGO.
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await requireAdmin("payments");
		if (error) return response;

		const validationResult = payoutSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {organisationId, utr, paidOn, note, expectedAmountPaise} = validationResult.data;
		const organisation = await prisma.organisation.findUnique({where: {id: organisationId}, select: {name: true, BankAccount: {select: {status: true}}}});

		if (!organisation) return NextResponse.json({error: "NGO not found"}, {status: 404});
		if (organisation.BankAccount?.status !== "VERIFIED") return NextResponse.json({error: "Verify this NGO's bank account before paying out"}, {status: 400});

		const payout = await prisma.$transaction(
			async (tx) => {
				const unpaid = await tx.donation.findMany({where: {organisationId, status: "SUCCESS", payoutId: null}, select: {id: true, ngoAmountPaise: true}});
				const amountPaise = unpaid.reduce((sum, donation) => sum + donation.ngoAmountPaise, 0);

				if (amountPaise !== expectedAmountPaise) {
					throw new Error(`The balance changed to ₹${(amountPaise / 100).toFixed(2)}. Please check and try again.`);
				}

				const created = await tx.ngoPayout.create({data: {organisationId, amountPaise, utr, paidOn: new Date(paidOn), note: note || null, createdById: user.id}});
				await tx.donation.updateMany({where: {id: {in: unpaid.map((donation) => donation.id)}, payoutId: null}, data: {payoutId: created.id}});
				return {id: created.id, amountPaise, donationCount: unpaid.length};
			},
			{timeout: 15000, maxWait: 10000},
		);

		const amount = `₹${(payout.amountPaise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2})}`;
		runInBackground(() => emailPayoutSent(payout.id));
		await logAudit(user, {action: "NGO_PAYOUT_RECORDED", entityType: "NgoPayout", entityId: payout.id, summary: `${amount} paid to ${organisation.name} (UTR ${utr}) for ${payout.donationCount} donation(s)`});
		await notifyOrganisation(organisationId, {type: "NGO_PAYOUT", title: `Payout of ${amount} sent`, message: `Bank reference (UTR) ${utr}, dated ${dayjs(paidOn).format("DD MMM YYYY")}.`, link: "/ngo/donations?tab=payouts"});

		return NextResponse.json({success: true, payout}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
