import {NextRequest, NextResponse} from "next/server";
import {requireAdmin} from "@/services/userService";
import {getPlatformSettings, savePlatformSettings} from "@/services/settingsService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {platformSettingsSchema} from "@/validationSchema/settingsSchema";

// Just the certificate fields, so moderators can edit branding without full Settings access
const brandingSchema = platformSettingsSchema.pick({certificateSignatoryName: true, certificateSignatoryTitle: true, certificateOrganisationLine: true});

export async function GET() {
	try {
		const {error, response} = await requireAdmin("certificates");
		if (error) return response;

		const settings = await getPlatformSettings();
		return NextResponse.json(
			{success: true, branding: {certificateSignatoryName: settings.certificateSignatoryName, certificateSignatoryTitle: settings.certificateSignatoryTitle, certificateOrganisationLine: settings.certificateOrganisationLine}},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await requireAdmin("certificates");
		if (error) return response;

		const validationResult = brandingSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const current = await getPlatformSettings();
		const changedKeys = await savePlatformSettings({...current, ...validationResult.data}, user.id);

		if (changedKeys.length) {
			await logAudit(user, {action: "CERTIFICATE_BRANDING_UPDATED", entityType: "Settings", summary: `Changed ${changedKeys.join(", ")}`, metadata: validationResult.data});
		}

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
