import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";

type TAuditActor = {id: string; email?: string | null; role?: string | null} | null | undefined;

export type TAuditInput = {
	action: string;
	entityType: string;
	entityId?: string | null;
	summary: string;
	metadata?: Prisma.InputJsonValue;
};

// Records a sensitive action for the admin Logs page. Like notifications, it never breaks the action itself.
export async function logAudit(actor: TAuditActor, entry: TAuditInput) {
	try {
		await prisma.auditLog.create({
			data: {
				actorId: actor?.id ?? null,
				actorEmail: actor?.email ?? null,
				actorRole: actor?.role ?? null,
				action: entry.action,
				entityType: entry.entityType,
				entityId: entry.entityId ?? null,
				summary: entry.summary,
				metadata: entry.metadata,
			},
		});
	} catch (error) {
		console.error("Failed to write audit log:", error);
	}
}
