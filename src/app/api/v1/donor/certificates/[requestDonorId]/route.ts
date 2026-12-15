import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {getActiveDonor} from "@/services/donorService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {getNgoLogoUrl} from "@/data/Brand";
import {getCompanyLogoUrl} from "@/data/Company";
import {getCertificateCompany} from "@/services/companyService";

type RouteParams = {params: Promise<{requestDonorId: string}>};

// One of the signed-in donor's own certificates, in the shape DonationCertificateView renders
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, donor} = await getActiveDonor();
		if (error) return response;

		const {requestDonorId} = await params;

		const requestDonor = await prisma.requestDonors.findFirst({
			where: {id: requestDonorId, donorId: donor.id},
			select: {
				DonationCertificate: {select: {certificateNumber: true, generatedAt: true, revokedAt: true}},
				Organisation: {select: {name: true, logoFilekey: true}},
			},
		});

		if (!requestDonor?.DonationCertificate || requestDonor.DonationCertificate.revokedAt) {
			return NextResponse.json({error: "Certificate not found"}, {status: 404});
		}

		const company = await getCertificateCompany(donor.userId, requestDonor.DonationCertificate.generatedAt);

		return NextResponse.json(
			{
				success: true,
				certificate: {
					certificateNumber: requestDonor.DonationCertificate.certificateNumber,
					generatedAt: requestDonor.DonationCertificate.generatedAt,
					donorName: donor.name ?? "",
					organisationName: requestDonor.Organisation?.name ?? "",
					organisationLogoUrl: getNgoLogoUrl(requestDonor.Organisation?.logoFilekey),
					companyName: company?.name ?? null,
					companyLogoUrl: getCompanyLogoUrl(company?.logoFilekey),
				},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
