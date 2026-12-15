import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {requireRole} from "@/services/userService";
import {companyData, saveOffices} from "@/services/companyService";
import {logAudit} from "@/services/auditService";
import {companyProfileSchema} from "@/validationSchema/companySchema";
import {getErrorMessage} from "@/utils/getErrorMessage";

export async function GET() {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		if (!user.companyId) return NextResponse.json({error: "Your company isn't approved yet"}, {status: 403});
		const company = await prisma.company.findUnique({
			where: {id: user.companyId},
			select: {
				name: true,
				type: true,
				industry: true,
				registrationNo: true,
				website: true,
				employeeCount: true,
				address: true,
				contactName: true,
				designation: true,
				contactEmail: true,
				contactPhone: true,
				emailDomains: true,
				requireWorkEmail: true,
				csrInterest: true,
				Offices: {select: {id: true, locationName: true, latitude: true, longitude: true}, orderBy: {createdAt: "asc"}},
			},
		});
		return NextResponse.json({success: true, company}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await requireRole(["company"]);
		if (error) return response;
		if (!user.companyId) return NextResponse.json({error: "Your company isn't approved yet"}, {status: 403});

		const validationResult = companyProfileSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const companyId = user.companyId;
		await prisma.$transaction(async (tx) => {
			await tx.company.update({where: {id: companyId}, data: companyData(validationResult.data)});
			await saveOffices(tx, companyId, validationResult.data.offices);
		});
		await logAudit(user, {action: "COMPANY_UPDATED", entityType: "Company", entityId: companyId, summary: `${validationResult.data.name} updated its company profile`});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
