import {NextRequest, NextResponse} from "next/server";
import {requireAdmin} from "@/services/userService";
import {getIntegrationForAdmin, saveIntegration} from "@/services/integrationService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {INTEGRATIONS, isIntegrationKey} from "@/validationSchema/integrationSchema";

type RouteParams = {params: Promise<{key: string}>};

// Payment gateways, email and WhatsApp settings (super admin only)
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response} = await requireAdmin("settings");
		if (error) return response;

		const {key} = await params;
		if (!isIntegrationKey(key)) return NextResponse.json({error: "Unknown integration"}, {status: 404});

		return NextResponse.json({success: true, ...(await getIntegrationForAdmin(key))}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function PUT(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("settings");
		if (error) return response;

		const {key} = await params;
		if (!isIntegrationKey(key)) return NextResponse.json({error: "Unknown integration"}, {status: 404});

		const body = await req.json();
		const configResult = INTEGRATIONS[key].config.safeParse(body?.config);
		const secretsResult = INTEGRATIONS[key].secrets.safeParse(body?.secrets ?? {});

		if (!configResult.success || !secretsResult.success) {
			const flattened = (configResult.success ? secretsResult : configResult).error!.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		await saveIntegration(key, configResult.data, secretsResult.data as Record<string, string | undefined>, user.id);

		const changedSecrets = Object.entries(secretsResult.data)
			.filter(([, value]) => !!value)
			.map(([secretKey]) => secretKey);
		await logAudit(user, {
			action: "INTEGRATION_UPDATED",
			entityType: "Integration",
			entityId: key,
			summary: `Updated ${key} settings${changedSecrets.length ? ` (replaced ${changedSecrets.join(", ")})` : ""}`,
			metadata: {config: configResult.data},
		});

		return NextResponse.json({success: true, ...(await getIntegrationForAdmin(key))}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
