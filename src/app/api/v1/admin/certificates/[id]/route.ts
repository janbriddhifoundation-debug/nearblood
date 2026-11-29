import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {notifyDonors} from "@/services/notificationService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {certificateRevokeSchema} from "@/validationSchema/adminSchema";

type RouteParams = {params: Promise<{id: string}>};

async function loadCertificate(id: string) {
	return prisma.donationCertificate.findUnique({
		where: {id},
		select: {id: true, certificateNumber: true, revokedAt: true, RequestDonor: {select: {donorId: true}}},
	});
}

// Revoke: the public verification page then reports the certificate as revoked
export async function DELETE(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("certificates");
		if (error) return response;

		const validationResult = certificateRevokeSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const certificate = await loadCertificate(id);

		if (!certificate) {
			return NextResponse.json({error: "Certificate not found"}, {status: 404});
		}
		if (certificate.revokedAt) {
			return NextResponse.json({error: "Certificate is already revoked"}, {status: 400});
		}

		const {revokeReason} = validationResult.data;
		await prisma.donationCertificate.update({where: {id}, data: {revokedAt: new Date(), revokeReason}});
		await logAudit(user, {action: "CERTIFICATE_REVOKED", entityType: "DonationCertificate", entityId: id, summary: `Revoked ${certificate.certificateNumber}: ${revokeReason}`});

		if (certificate.RequestDonor.donorId) {
			await notifyDonors([certificate.RequestDonor.donorId], {type: "CERTIFICATE_REVOKED", title: `Certificate ${certificate.certificateNumber} was revoked`, message: revokeReason, link: "/donor/certificates"});
		}

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Restore a revoked certificate
export async function PATCH(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("certificates");
		if (error) return response;

		const {id} = await params;
		const certificate = await loadCertificate(id);

		if (!certificate?.revokedAt) {
			return NextResponse.json({error: "Certificate is not revoked"}, {status: 400});
		}

		await prisma.donationCertificate.update({where: {id}, data: {revokedAt: null, revokeReason: null}});
		await logAudit(user, {action: "CERTIFICATE_RESTORED", entityType: "DonationCertificate", entityId: id, summary: `Restored ${certificate.certificateNumber}`});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
