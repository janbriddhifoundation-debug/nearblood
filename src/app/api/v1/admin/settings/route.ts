import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getPlatformSettings, savePlatformSettings} from "@/services/settingsService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {platformSettingsRefined, TPlatformSettings} from "@/validationSchema/settingsSchema";

export async function GET() {
	try {
		const {error, response} = await requireAdmin("settings");
		if (error) return response;

		const [settings, organisations] = await Promise.all([getPlatformSettings(), prisma.organisation.findMany({where: {approvedAt: {not: null}}, orderBy: {name: "asc"}, select: {id: true, name: true}})]);
		return NextResponse.json({success: true, settings, organisations}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await requireAdmin("settings");
		if (error) return response;

		const validationResult = platformSettingsRefined.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const before = await getPlatformSettings();
		const changedKeys = await savePlatformSettings(validationResult.data, user.id);

		if (changedKeys.length) {
			await logAudit(user, {
				action: "SETTINGS_UPDATED",
				entityType: "Settings",
				summary: `Changed ${changedKeys.join(", ")}`,
				metadata: Object.fromEntries((changedKeys as (keyof TPlatformSettings)[]).map((key) => [key, {from: before[key], to: validationResult.data[key]}])),
			});
		}

		return NextResponse.json({success: true, changedKeys, settings: await getPlatformSettings()}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
