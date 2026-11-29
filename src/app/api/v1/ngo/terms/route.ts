import {NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {getPlatformSettings} from "@/services/settingsService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Whether this NGO has accepted the current NGO terms
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (user.role !== "ngo") {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		const [organisation, settings] = await Promise.all([prisma.organisation.findFirst({where: {userId: user.id}, select: {termsAcceptedAt: true, termsVersion: true}}), getPlatformSettings()]);

		return NextResponse.json(
			{
				success: true,
				currentVersion: settings.ngoTermsVersion,
				// Shown only to NGOs, in their terms (payers don't see the split)
				platformFeePercent: settings.platformFeePercent,
				acceptedVersion: organisation?.termsVersion ?? null,
				acceptedAt: organisation?.termsAcceptedAt ?? null,
				isCurrent: organisation?.termsVersion === settings.ngoTermsVersion,
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Accept the current NGO terms (version recorded for proof)
export async function POST() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		if (user.role !== "ngo") {
			return NextResponse.json({error: "Unauthorized request"}, {status: 403});
		}

		const organisation = await prisma.organisation.findFirst({where: {userId: user.id}, select: {id: true, name: true}});
		if (!organisation) {
			return NextResponse.json({error: "Register your organisation first"}, {status: 400});
		}

		const {ngoTermsVersion} = await getPlatformSettings();
		await prisma.organisation.update({where: {id: organisation.id}, data: {termsAcceptedAt: new Date(), termsVersion: ngoTermsVersion}});
		await logAudit(user, {action: "NGO_TERMS_ACCEPTED", entityType: "Organisation", entityId: organisation.id, summary: `${organisation.name} accepted NGO terms ${ngoTermsVersion}`});

		return NextResponse.json({success: true, version: ngoTermsVersion}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
