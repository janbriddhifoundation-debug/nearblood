import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {userUpdateSchema} from "@/validationSchema/adminSchema";

type RouteParams = {params: Promise<{id: string}>};

// Suspend/reactivate an account, or switch a personal account between requester and donor (or clear its role).
// Admin accounts are managed on the Staff page, never here.
export async function PATCH(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user: admin} = await requireAdmin("users");
		if (error) return response;

		const validationResult = userUpdateSchema.safeParse(await req.json());

		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}

		const {id} = await params;
		const {status, role, reason} = validationResult.data;

		if (id === admin.id) {
			return NextResponse.json({error: "You can't change your own account here"}, {status: 400});
		}

		const target = await prisma.user.findUnique({
			where: {id},
			select: {id: true, email: true, role: true, status: true, Organisation: {select: {id: true}, take: 1}, Donor: {select: {id: true}}},
		});

		if (!target) {
			return NextResponse.json({error: "User not found"}, {status: 404});
		}

		if (target.role === "admin") {
			return NextResponse.json({error: "Admin accounts are managed on the Staff page"}, {status: 400});
		}

		if (role !== undefined) {
			// An NGO account with no NGO registered yet (form never submitted) can still be corrected
			if (target.Organisation.length) {
				return NextResponse.json({error: "This account has a registered NGO, so it can't be switched to a personal role"}, {status: 400});
			}
			if (role === null && target.Donor) {
				return NextResponse.json({error: "This person has a donor profile, so their role can't be cleared"}, {status: 400});
			}
		}

		const updated = await prisma.user.update({
			where: {id},
			data: {...(status !== undefined ? {status} : {}), ...(role !== undefined ? {role} : {})},
			select: {id: true, role: true, status: true},
		});

		const changes = [status !== undefined && status !== target.status ? `status ${target.status} -> ${status}` : null, role !== undefined && role !== target.role ? `role ${target.role ?? "none"} -> ${role ?? "none"}` : null].filter(Boolean);

		if (changes.length) {
			await logAudit(admin, {
				action: status === "suspended" ? "USER_SUSPENDED" : status === "active" && target.status !== "active" ? "USER_ACTIVATED" : "USER_ROLE_CHANGED",
				entityType: "User",
				entityId: id,
				summary: `${target.email}: ${changes.join(", ")}${reason ? ` (${reason})` : ""}`,
			});
		}

		return NextResponse.json({success: true, user: updated}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
