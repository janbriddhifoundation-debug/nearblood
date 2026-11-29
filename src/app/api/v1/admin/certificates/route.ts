import {NextRequest, NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Admin: every certificate issued on the platform
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("certificates");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 100);
		const search = searchParams.get("search")?.trim();
		const status = searchParams.get("status");

		const where: Prisma.DonationCertificateWhereInput = {};

		if (status === "valid") where.revokedAt = null;
		if (status === "revoked") where.revokedAt = {not: null};
		if (search) {
			where.OR = [
				{certificateNumber: {contains: search, mode: "insensitive"}},
				{RequestDonor: {Donor: {name: {contains: search, mode: "insensitive"}}}},
				{RequestDonor: {Organisation: {name: {contains: search, mode: "insensitive"}}}},
				{RequestDonor: {requestId: {contains: search, mode: "insensitive"}}},
			];
		}

		const [certificates, total, revokedCount] = await Promise.all([
			prisma.donationCertificate.findMany({
				where,
				orderBy: {generatedAt: "desc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					certificateNumber: true,
					generatedAt: true,
					revokedAt: true,
					revokeReason: true,
					RequestDonor: {
						select: {
							requestId: true,
							Donor: {select: {name: true, bloodGroup: true}},
							Organisation: {select: {name: true}},
							Request: {select: {hospital: true}},
						},
					},
				},
			}),
			prisma.donationCertificate.count({where}),
			prisma.donationCertificate.count({where: {revokedAt: {not: null}}}),
		]);

		const data = certificates.map(({RequestDonor, ...certificate}) => ({
			...certificate,
			requestId: RequestDonor.requestId,
			donorName: RequestDonor.Donor?.name ?? null,
			donorBloodGroup: RequestDonor.Donor?.bloodGroup ?? null,
			organisationName: RequestDonor.Organisation?.name ?? null,
			hospital: RequestDonor.Request?.hospital ?? null,
		}));

		return NextResponse.json({success: true, data, pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)}, revokedCount}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
