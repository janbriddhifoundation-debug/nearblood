import {NextRequest, NextResponse} from "next/server";
import {Prisma, ProofReviewStatus} from "@prisma/client";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Admin: donation proofs uploaded by requesters and NGOs, for after-the-fact review
export async function GET(req: NextRequest) {
	try {
		const {error, response} = await requireAdmin("proofs");
		if (error) return response;

		const searchParams = req.nextUrl.searchParams;
		const page = Math.max(Number(searchParams.get("page")) || 1, 1);
		const pageSize = Math.min(Math.max(Number(searchParams.get("pageSize")) || 10, 1), 100);
		const reviewStatus = searchParams.get("reviewStatus");
		const search = searchParams.get("search")?.trim();

		const where: Prisma.DonationProofWhereInput = {};

		if (reviewStatus && Object.values(ProofReviewStatus).includes(reviewStatus as ProofReviewStatus)) {
			where.reviewStatus = reviewStatus as ProofReviewStatus;
		}
		if (search) {
			where.OR = [{requestId: {contains: search, mode: "insensitive"}}, {Request: {hospital: {contains: search, mode: "insensitive"}}}, {Request: {user: {email: {contains: search, mode: "insensitive"}}}}];
		}

		const [proofs, total, statusCounts] = await Promise.all([
			prisma.donationProof.findMany({
				where,
				orderBy: {createdAt: "desc"},
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					filekey: true,
					createdAt: true,
					reviewStatus: true,
					reviewNote: true,
					reviewedAt: true,
					Request: {
						select: {
							id: true,
							hospital: true,
							bloodGroup: true,
							units: true,
							feedback: true,
							user: {select: {email: true}},
							RequestActivity: {select: {activity: true}, orderBy: {createdAt: "desc"}, take: 1},
							RequestDonors: {select: {Organisation: {select: {name: true}}, DonationCertificate: {select: {id: true}}}},
						},
					},
				},
			}),
			prisma.donationProof.count({where}),
			prisma.donationProof.groupBy({by: ["reviewStatus"], _count: {_all: true}}),
		]);

		// Who uploaded each file (requester or NGO), from the upload records
		const uploads = await prisma.upload.findMany({
			where: {filekey: {in: proofs.map((proof) => proof.filekey)}},
			select: {filekey: true, User: {select: {email: true, role: true}}},
		});
		const uploaderByFile = Object.fromEntries(uploads.map((upload) => [upload.filekey, upload.User]));

		const data = proofs.map((proof) => ({
			id: proof.id,
			fileUrl: `/api/s3/donation-proof/${proof.filekey}`,
			uploadedAt: proof.createdAt,
			uploadedBy: uploaderByFile[proof.filekey] ?? null,
			reviewStatus: proof.reviewStatus,
			reviewNote: proof.reviewNote,
			reviewedAt: proof.reviewedAt,
			request: {
				id: proof.Request.id,
				hospital: proof.Request.hospital,
				bloodGroup: proof.Request.bloodGroup,
				units: proof.Request.units,
				feedback: proof.Request.feedback,
				requesterEmail: proof.Request.user.email,
				status: proof.Request.RequestActivity[0]?.activity ?? "UNKNOWN",
				ngos: [...new Set(proof.Request.RequestDonors.map((rd) => rd.Organisation?.name).filter(Boolean))],
				certificatesIssued: proof.Request.RequestDonors.filter((rd) => rd.DonationCertificate).length,
			},
		}));

		return NextResponse.json(
			{
				success: true,
				data,
				pagination: {page, pageSize, total, totalPages: Math.ceil(total / pageSize)},
				counts: Object.fromEntries(statusCounts.map((row) => [row.reviewStatus, row._count._all])),
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
