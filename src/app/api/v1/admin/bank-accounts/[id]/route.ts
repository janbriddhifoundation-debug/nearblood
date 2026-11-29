import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {notifyOrganisation} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailNgoBankReviewed} from "@/services/messaging/emails";
import {decryptText} from "@/utils/encryption";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {bankReviewSchema} from "@/validationSchema/bankSchema";

type RouteParams = {params: Promise<{id: string}>};

// Full account number, for making a payout. Every view is logged.
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("payments");
		if (error) return response;

		const {id} = await params;
		const account = await prisma.organisationBankAccount.findUnique({where: {id}, select: {accountNumberEncrypted: true, ifsc: true, accountHolderName: true, Organisation: {select: {id: true, name: true}}}});

		if (!account) {
			return NextResponse.json({error: "Bank account not found"}, {status: 404});
		}

		await logAudit(user, {action: "BANK_ACCOUNT_VIEWED", entityType: "Organisation", entityId: account.Organisation.id, summary: `Viewed full bank account number of ${account.Organisation.name}`});

		return NextResponse.json({success: true, accountNumber: decryptText(account.accountNumberEncrypted), ifsc: account.ifsc, accountHolderName: account.accountHolderName}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Verify or reject an NGO's bank details
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("payments");
		if (error) return response;

		const validationResult = bankReviewSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const {status, reviewNote} = validationResult.data;
		const account = await prisma.organisationBankAccount.findUnique({where: {id}, select: {organisationId: true, accountNumberLast4: true, Organisation: {select: {name: true}}}});

		if (!account) {
			return NextResponse.json({error: "Bank account not found"}, {status: 404});
		}

		const isVerified = status === "VERIFIED";
		await prisma.organisationBankAccount.update({
			where: {id},
			data: {status, reviewNote: reviewNote || null, verifiedAt: isVerified ? new Date() : null, verifiedById: isVerified ? user.id : null},
		});

		await logAudit(user, {
			action: isVerified ? "NGO_BANK_VERIFIED" : "NGO_BANK_REJECTED",
			entityType: "Organisation",
			entityId: account.organisationId,
			summary: `${isVerified ? "Verified" : "Rejected"} bank ••••${account.accountNumberLast4} of ${account.Organisation.name}${reviewNote ? `: ${reviewNote}` : ""}`,
		});

		runInBackground(() => emailNgoBankReviewed(account.organisationId, isVerified, reviewNote));

		await notifyOrganisation(account.organisationId, {
			type: isVerified ? "NGO_BANK_VERIFIED" : "NGO_BANK_REJECTED",
			title: isVerified ? "Bank details verified" : "Bank details need changes",
			message: isVerified ? "You can now receive donations from people whose requests you fulfil." : (reviewNote ?? "Please check and resubmit your bank details."),
			link: "/ngo/donations?tab=bank",
		});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
