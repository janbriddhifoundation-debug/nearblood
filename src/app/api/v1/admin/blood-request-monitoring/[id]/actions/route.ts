import {NextRequest, NextResponse} from "next/server";
import dayjs from "dayjs";
import {prisma} from "../../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {logAudit} from "@/services/auditService";
import {notifyUsers} from "@/services/notificationService";
import {getLatestActivity} from "@/services/ngoRequestService";
import {getRequestNgoIds} from "@/services/requestCoverageService";
import {recordRequestEvent} from "@/services/requestEventService";
import {resendRequestMessage} from "@/services/requestMessageLogService";
import {cancelRequest, changeRequestDate} from "@/services/requestStatusService";
import {alertNgosOfRequest} from "@/services/messaging/requestMessages";
import {closeReasonLabel} from "@/data/RequestEvents";
import {isOpenRequest} from "@/data/RequestStatus";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {requestActionSchema} from "@/validationSchema/requestMonitorSchema";

type RouteParams = {params: Promise<{id: string}>};

// An NGO gets at most one reminder in this time, also when two staff members press the button
const REMIND_AGAIN_MINUTES = 15;

// What our team can do for a request. Everyone who sees requests may add notes and take on a follow-up; the rest needs requests_manage.
export async function POST(req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response, user} = await requireAdmin("requests");
		if (error) return response;

		const validationResult = requestActionSchema.safeParse(await req.json());
		if (!validationResult.success) {
			const flattened = validationResult.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}
		const body = validationResult.data;
		if (body.action !== "note" && body.action !== "assign" && !hasAdminPermission(user, "requests_manage")) return NextResponse.json({error: "You don't have permission to do this"}, {status: 403});

		const {id} = await params;
		const request = await prisma.request.findUnique({where: {id}, select: {id: true, organisationId: true, sharedNgoIds: true, latitude: true, longitude: true, assignedToId: true}});
		if (!request) return NextResponse.json({error: "Request not found"}, {status: 404});

		const actor = {type: "ADMIN" as const, id: user.id};
		const refuse = (message: string, status = 409) => NextResponse.json({error: message}, {status});
		const done = async (action: string, summary: string) => {
			await logAudit(user, {action, entityType: "Request", entityId: id, summary: `${id}: ${summary}`});
			return NextResponse.json({success: true}, {status: 200});
		};

		if (body.action === "note") {
			await recordRequestEvent({requestId: id, type: "NOTE", actor, detail: {note: body.note}});
			return done("REQUEST_NOTE_ADDED", "note added");
		}

		if (body.action === "assign") {
			const member = body.userId ? await prisma.user.findFirst({where: {id: body.userId, role: "admin", status: "active"}, select: {id: true, name: true, email: true, role: true, staffRole: true}}) : null;
			if (body.userId && !hasAdminPermission(member, "requests")) return refuse("This person can't handle requests", 400);
			if ((member?.id ?? null) === request.assignedToId) return refuse("Already assigned like this");
			const name = member ? (member.name ?? member.email) : null;
			await prisma.request.update({where: {id}, data: {assignedToId: member?.id ?? null}});
			await recordRequestEvent({requestId: id, type: "ASSIGNED", actor, detail: {to: name}});
			if (member && member.id !== user.id) await notifyUsers([member.id], {type: "REQUEST_ASSIGNED", title: `Please follow up ${id}`, message: `${user.name ?? "A colleague"} assigned this blood request to you.`, link: `/admin/blood-request-monitoring/${id}`, requestId: id});
			return done("REQUEST_ASSIGNED", name ? `assigned to ${name}` : "no longer assigned");
		}

		if (body.action === "resend") {
			const result = await resendRequestMessage(id, body.messageId);
			if (result.error !== null) return refuse(result.error);
			await recordRequestEvent({requestId: id, type: "MESSAGE_RESENT", actor, detail: {message: result.sent}});
			return done("REQUEST_MESSAGE_RESENT", "message sent again");
		}

		if (body.action === "new_date") {
			const problem = await changeRequestDate(id, new Date(body.requirementDate), actor);
			if (problem) return refuse(problem);
			return done("REQUEST_DATE_CHANGED", `sent again for ${dayjs(body.requirementDate).format("D MMM YYYY, h:mm A")}`);
		}

		if (body.action === "close") {
			const problem = await cancelRequest(id, body.reason, actor, body.note || undefined);
			if (problem) return refuse(problem);
			return done("REQUEST_CLOSED_BY_TEAM", `closed (${closeReasonLabel(body.reason).toLowerCase()})`);
		}

		// Sending to, or reminding, an NGO
		if (!isOpenRequest(await getLatestActivity(id))) return refuse("This request is no longer open. Reopen it first.");
		const ngo = await prisma.organisation.findFirst({where: {id: body.organisationId, approvedAt: {not: null}}, select: {id: true, name: true}});
		if (!ngo) return refuse("NGO not found, or not approved yet", 404);

		if (body.action === "send_to_ngo") {
			// People who use an NGO's own link chose that NGO
			if (request.organisationId && request.organisationId !== ngo.id) return refuse("This request came through an NGO's own link, so it stays with that NGO");
			const alerted = await prisma.requestEvent.count({where: {requestId: id, organisationId: ngo.id, type: "NGO_ALERTED"}});
			if (alerted) return refuse("This NGO already has the request. You can send a reminder.");
			const reached = (await getRequestNgoIds(request)).includes(ngo.id);
			if (!reached) await prisma.request.update({where: {id}, data: {sharedNgoIds: {push: ngo.id}}});
			await alertNgosOfRequest(id, [ngo.id], {actor});
			return done("REQUEST_SENT_TO_NGO", `sent to ${ngo.name}`);
		}

		const recent = await prisma.requestEvent.findFirst({where: {requestId: id, organisationId: ngo.id, type: {in: ["NGO_ALERTED", "NGO_REMINDED"]}}, orderBy: {createdAt: "desc"}, select: {type: true, createdAt: true}});
		if (!recent) return refuse("This NGO doesn't have the request yet. Send it first.");
		if (recent.type === "NGO_REMINDED" && dayjs().diff(recent.createdAt, "minute") < REMIND_AGAIN_MINUTES) return refuse(`This NGO was reminded a few minutes ago. Try again in ${REMIND_AGAIN_MINUTES} minutes, or call them.`);
		await alertNgosOfRequest(id, [ngo.id], {reminder: true, actor});
		return done("REQUEST_NGO_REMINDED", `reminded ${ngo.name}`);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
