import {NextResponse} from "next/server";
import dayjs from "dayjs";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {countRequestsNeedingAttention} from "@/services/requestMonitorService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {DEMO_REQUEST_MARKER} from "@/data/Reviewer";

type TRequestCounts = {open: bigint; ongoing: bigint; awaitingClose: bigint; closed: bigint};

// One call for the admin home: headline numbers, what needs attention, and recent activity.
// Every section is only included when the staff member's role may see that area.
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (user.role !== "admin") return NextResponse.json({error: "You don't have permission to do this"}, {status: 403});

		const can = (permission: Parameters<typeof hasAdminPermission>[1]) => hasAdminPermission(user, permission);
		const monthStart = dayjs().startOf("month").toDate();

		const [ngos, requests, people, money, queue, activity] = await Promise.all([
			can("ngos")
				? Promise.all([
						prisma.organisation.count({where: {approvedAt: {not: null}}}),
						prisma.organisation.count({where: {approvedAt: null}}),
						prisma.organisation.findMany({where: {approvedAt: null}, orderBy: {createdAt: "desc"}, take: 5, select: {id: true, name: true, type: true, createdAt: true}}),
					]).then(([approved, pending, pendingList]) => ({approved, pending, pendingList}))
				: null,
			can("requests")
				? prisma
						.$queryRaw<TRequestCounts[]>`
							SELECT
								COUNT(*) FILTER (WHERE ra.activity = 'REQUEST_SENT') AS open,
								COUNT(*) FILTER (WHERE ra.activity = 'DONORS_ASSIGNED') AS ongoing,
								COUNT(*) FILTER (WHERE ra.activity = 'DONATION_PROOF_SUBMITTED') AS "awaitingClose",
								COUNT(*) FILTER (WHERE ra.activity = 'REQUEST_CLOSED') AS closed
							FROM "Request" r
							LEFT JOIN (SELECT DISTINCT ON ("requestId") "requestId", activity FROM "RequestActivity" ORDER BY "requestId", "createdAt" DESC) ra ON ra."requestId" = r.id
							WHERE r.notes IS DISTINCT FROM ${DEMO_REQUEST_MARKER}`
						.then(([row]) => ({open: Number(row?.open ?? 0), ongoing: Number(row?.ongoing ?? 0), awaitingClose: Number(row?.awaitingClose ?? 0), closed: Number(row?.closed ?? 0)}))
				: null,
			can("donors") || can("users")
				? Promise.all([
						prisma.donor.count({where: {status: "APPROVED"}}),
						prisma.donor.count({where: {status: "PENDING", organisationId: {not: null}}}),
						prisma.user.count({where: {role: {not: "admin"}}}),
						prisma.donationCertificate.count({where: {revokedAt: null}}),
						// Waiting list: signed up where no NGO works yet
						prisma.donor.count({where: {status: "PENDING", organisationId: null}}),
						// Picked "Become a donor" but never submitted the donor form
						prisma.user.count({where: {role: "donor", Donor: {is: null}}}),
					]).then(([donors, pendingDonors, users, certificates, waitingListDonors, unfinishedDonors]) => ({donors, pendingDonors, users, certificates, waitingListDonors, unfinishedDonors}))
				: null,
			can("payments")
				? Promise.all([
						prisma.donation.aggregate({where: {status: "SUCCESS"}, _sum: {amountPaise: true}, _count: true}),
						prisma.donation.aggregate({where: {status: "SUCCESS", paidAt: {gte: monthStart}}, _sum: {amountPaise: true}}),
					]).then(([total, month]) => ({totalPaise: total._sum.amountPaise ?? 0, count: total._count, monthPaise: month._sum.amountPaise ?? 0}))
				: null,
			Promise.all([
				can("payments") ? prisma.organisationBankAccount.count({where: {status: "PENDING"}}) : Promise.resolve(null),
				can("proofs") ? prisma.donationProof.count({where: {reviewStatus: "PENDING"}}) : Promise.resolve(null),
				can("support") ? prisma.supportTicket.count({where: {status: {in: ["OPEN", "IN_PROGRESS"]}}}) : Promise.resolve(null),
				can("requests") ? countRequestsNeedingAttention() : Promise.resolve(null),
			]).then(([bankAccounts, proofs, tickets, requests]) => ({bankAccounts, proofs, tickets, requests})),
			can("logs") ? prisma.auditLog.findMany({orderBy: {createdAt: "desc"}, take: 8, select: {id: true, summary: true, actorEmail: true, createdAt: true, entityType: true}}) : null,
		]);

		return NextResponse.json({success: true, data: {ngos, requests, people, money, queue, activity}});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
