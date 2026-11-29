import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getPlatformSettings} from "@/services/settingsService";
import {notifyAdmins} from "@/services/notificationService";
import {logAudit} from "@/services/auditService";
import {encryptText} from "@/utils/encryption";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {ngoBankAccountSchema} from "@/validationSchema/bankSchema";

// The NGO's payout bank account (account number masked) and its verification status
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!user.organisationId) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		const account = await prisma.organisationBankAccount.findUnique({
			where: {organisationId: user.organisationId},
			select: {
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
			},
		});

		return NextResponse.json({success: true, account: account ? {...account, chequeUrl: `/api/s3/ngo-bank-docs/${account.cancelledChequeFilekey}`} : null}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Add or change bank details. Every change goes back to PENDING until an admin verifies it.
export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (!user.organisationId) {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		const [organisation, settings] = await Promise.all([
			prisma.organisation.findUnique({where: {id: user.organisationId}, select: {id: true, name: true, termsVersion: true}}),
			getPlatformSettings(),
		]);

		if (organisation?.termsVersion !== settings.ngoTermsVersion) {
			return NextResponse.json({error: "Please accept the NGO terms first"}, {status: 400});
		}

		const validationResult = ngoBankAccountSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {accountNumber, reg80GValidTill, upiId, branchName, reg80GNumber, accountHolderName, ifsc, bankName, pan, cancelledChequeFilekey} = validationResult.data;
		const details = {accountHolderName, ifsc, bankName, pan, cancelledChequeFilekey};

		// The cheque must be one this NGO account uploaded
		const upload = await prisma.upload.findFirst({where: {filekey: details.cancelledChequeFilekey, userId: user.id}, select: {id: true}});
		if (!upload) {
			return NextResponse.json({error: "Please upload the cancelled cheque again"}, {status: 400});
		}

		const data = {
			...details,
			branchName: branchName || null,
			upiId: upiId || null,
			reg80GNumber: reg80GNumber || null,
			reg80GValidTill: reg80GValidTill ? new Date(reg80GValidTill) : null,
			accountNumberEncrypted: encryptText(accountNumber),
			accountNumberLast4: accountNumber.slice(-4),
			status: "PENDING" as const,
			reviewNote: null,
			verifiedAt: null,
			verifiedById: null,
		};

		await prisma.organisationBankAccount.upsert({
			where: {organisationId: organisation.id},
			update: data,
			create: {...data, organisationId: organisation.id},
		});

		await logAudit(user, {action: "NGO_BANK_SUBMITTED", entityType: "Organisation", entityId: organisation.id, summary: `${organisation.name} submitted bank account ••••${data.accountNumberLast4} (${details.ifsc})`});
		await notifyAdmins({type: "NGO_BANK_SUBMITTED", title: "Bank details to verify", message: `${organisation.name} submitted bank details for donation payouts.`, link: "/admin/payments?tab=bank"});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
