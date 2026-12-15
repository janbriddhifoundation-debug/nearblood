import {NextRequest, NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "../../../../../../prisma/prisma";
import {getActiveUser} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {getErrorMessage} from "@/utils/getErrorMessage";

const switchRoleSchema = z.object({role: z.enum(["user", "donor"], {errorMap: () => ({message: "Please choose donor or requester"})})});

// "I'm not an NGO": someone who picked "Register Your NGO" at sign-up by mistake moves to a personal account.
// Only allowed while no NGO has been registered on the account.
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		// Also used by company accounts that picked "I Represent a Company" by mistake
		if (user.role !== "ngo" && user.role !== "company") {
			return NextResponse.json({error: "Only NGO and company accounts can switch here"}, {status: 403});
		}

		const validationResult = switchRoleSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}
		const {role} = validationResult.data;

		const registered = user.role === "ngo" ? await prisma.organisation.count({where: {userId: user.id}}) : await prisma.company.count({where: {userId: user.id}});
		if (registered) {
			const kind = user.role === "ngo" ? "an NGO" : "a company";
			return NextResponse.json({error: `You've already registered ${kind}, so this account can't switch. Please contact support.`}, {status: 400});
		}

		await prisma.user.update({where: {id: user.id}, data: {role}});
		await logAudit(user, {action: "USER_ROLE_CHANGED", entityType: "User", entityId: user.id, summary: `Switched own account from ${user.role} to ${role} before registering`});

		return NextResponse.json({success: true, role}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
