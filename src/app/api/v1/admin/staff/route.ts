import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {notifyUsers} from "@/services/notificationService";
import {runInBackground} from "@/services/messaging/background";
import {emailStaffAdded} from "@/services/messaging/emails";
import {STAFF_ROLES} from "@/utils/adminPermissions";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {getStaffRole} from "@/utils/adminPermissions";
import {staffInviteSchema} from "@/validationSchema/adminSchema";

// All admin staff
export async function GET() {
	try {
		const {error, response} = await requireAdmin("staff");
		if (error) return response;

		const staff = await prisma.user.findMany({
			where: {role: "admin"},
			orderBy: {createdAt: "asc"},
			select: {id: true, name: true, email: true, image: true, staffRole: true, status: true, createdAt: true},
		});

		return NextResponse.json({success: true, data: staff.map((member) => ({...member, staffRole: getStaffRole(member.staffRole)}))}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

// Give someone admin access by email. If they've never signed in, the account is created and they get access on first Google sign-in.
export async function POST(req: NextRequest) {
	try {
		const {error, response, user: admin} = await requireAdmin("staff");
		if (error) return response;

		const validationResult = staffInviteSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {email, staffRole} = validationResult.data;

		const existing = await prisma.user.findFirst({
			where: {email: {equals: email, mode: "insensitive"}},
			select: {id: true, role: true, Organisation: {select: {id: true}, take: 1}, Donor: {select: {id: true}}},
		});

		if (existing?.role === "admin") {
			return NextResponse.json({error: "This person is already on the staff"}, {status: 409});
		}

		if (existing && (existing.Organisation.length || existing.Donor)) {
			return NextResponse.json({error: "This account belongs to an NGO or a donor. Ask them to use a separate Google account for admin work."}, {status: 400});
		}

		const member = existing
			? await prisma.user.update({where: {id: existing.id}, data: {role: "admin", staffRole, status: "active"}, select: {id: true, email: true}})
			: await prisma.user.create({data: {email, role: "admin", staffRole}, select: {id: true, email: true}});

		runInBackground(() => emailStaffAdded(member.email, STAFF_ROLES.find((role) => role.value === staffRole)?.label ?? staffRole));
		await logAudit(admin, {action: "STAFF_ADDED", entityType: "User", entityId: member.id, summary: `${member.email} added as ${staffRole}`});

		if (existing) {
			await notifyUsers([member.id], {type: "STAFF_ADDED", title: "You've been given admin access", message: "Sign out and back in to open the admin dashboard.", link: "/admin/dashboard"});
		}

		return NextResponse.json({success: true, member, invited: !existing}, {status: 201});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
