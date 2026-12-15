import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {workplaceJoinSchema} from "@/validationSchema/companySchema";
import {getCompanyLogoUrl} from "@/data/Company";
import {isPersonalRole} from "@/utils/roleRoutes";
import {getErrorMessage} from "@/utils/getErrorMessage";

async function loadMembership(userId: string) {
	const member = await prisma.companyMember.findUnique({
		where: {userId},
		select: {
			officeId: true,
			department: true,
			shareName: true,
			shareBloodGroup: true,
			workEmail: true,
			joinedAt: true,
			Company: {select: {name: true, inviteCode: true, logoFilekey: true, approvedAt: true, Offices: {select: {id: true, locationName: true}, orderBy: {createdAt: "asc"}}}},
		},
	});
	if (!member) return null;
	const {Company, ...rest} = member;
	return {...rest, companyName: Company.name, inviteCode: Company.inviteCode, companyLogoUrl: getCompanyLogoUrl(Company.logoFilekey), companyActive: !!Company.approvedAt, offices: Company.Offices};
}

// The signed-in person's workplace programme (shown on their donor profile)
export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (!isPersonalRole(user.role)) return NextResponse.json({success: true, membership: null}, {status: 200});
		return NextResponse.json({success: true, membership: await loadMembership(user.id)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Change office, department or what the company may see
export async function PUT(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		const validationResult = workplaceJoinSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const member = await prisma.companyMember.findUnique({where: {userId: user.id}, select: {Company: {select: {Offices: {select: {id: true}}}}}});
		if (!member) return NextResponse.json({error: "You haven't joined a workplace programme"}, {status: 404});

		const {officeId, department, shareName, shareBloodGroup} = validationResult.data;
		if (officeId && !member.Company.Offices.some((office) => office.id === officeId)) return NextResponse.json({error: "Choose one of the listed offices"}, {status: 400});

		await prisma.companyMember.update({where: {userId: user.id}, data: {officeId: officeId || null, department: department || null, shareName, shareBloodGroup: shareName && shareBloodGroup}});
		return NextResponse.json({success: true, membership: await loadMembership(user.id)}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Leave the workplace programme. Donor profile and NGO stay as they are.
export async function DELETE() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		await prisma.companyMember.deleteMany({where: {userId: user.id}});
		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
