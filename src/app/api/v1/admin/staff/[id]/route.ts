import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {getStaffRole} from "@/utils/adminPermissions";
import {staffUpdateSchema} from "@/validationSchema/adminSchema";

type RouteParams = {params: Promise<{id: string}>};

// Loads a staff member another super admin may change: not yourself, and never the last super admin
async function getChangeableStaff(id: string, adminId: string, nextRole: string | null) {
	if (id === adminId) {
		return {error: NextResponse.json({error: "You can't change your own staff access"}, {status: 400}), member: null};
	}

	const member = await prisma.user.findFirst({where: {id, role: "admin"}, select: {id: true, email: true, staffRole: true}});

	if (!member) {
		return {error: NextResponse.json({error: "Staff member not found"}, {status: 404}), member: null};
	}

	if (getStaffRole(member.staffRole) === "super_admin" && nextRole !== "super_admin") {
		const admins = await prisma.user.findMany({where: {role: "admin", status: "active"}, select: {staffRole: true}});
		const superAdmins = admins.filter((admin) => getStaffRole(admin.staffRole) === "super_admin").length;
		if (superAdmins <= 1) {
			return {error: NextResponse.json({error: "There must always be at least one super admin"}, {status: 400}), member: null};
		}
	}

	return {error: null, member};
}

// Change a staff member's role
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user: admin} = await requireAdmin("staff");
		if (error) return response;

		const validationResult = staffUpdateSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const {staffRole} = validationResult.data;
		const check = await getChangeableStaff(id, admin.id, staffRole);
		if (check.error) return check.error;

		await prisma.user.update({where: {id}, data: {staffRole}});
		await logAudit(admin, {action: "STAFF_ROLE_CHANGED", entityType: "User", entityId: id, summary: `${check.member.email}: ${getStaffRole(check.member.staffRole)} -> ${staffRole}`});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Remove admin access. The account stays; they pick a role again the next time they sign in.
export async function DELETE(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user: admin} = await requireAdmin("staff");
		if (error) return response;

		const {id} = await params;
		const check = await getChangeableStaff(id, admin.id, null);
		if (check.error) return check.error;

		await prisma.user.update({where: {id}, data: {role: null, staffRole: null}});
		await logAudit(admin, {action: "STAFF_REMOVED", entityType: "User", entityId: id, summary: `${check.member.email} removed from staff`});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
