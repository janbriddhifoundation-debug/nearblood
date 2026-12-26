import {NextRequest, NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import {prisma} from "../../prisma/prisma";
import {logAudit} from "@/services/auditService";
import {ngoPhoneSchema} from "@/validationSchema/ngoContactSchema";

const PHONE_TAKEN = "This phone number is already used by another NGO";

// Change the phone of an NGO's contact person. Callers check who is allowed to.
export async function updateNgoPhone(req: NextRequest, organisationId: string, actor: Parameters<typeof logAudit>[0]) {
	const validationResult = ngoPhoneSchema.safeParse(await req.json());
	if (!validationResult.success) return NextResponse.json({error: validationResult.error.issues[0].message}, {status: 400});
	const {phone} = validationResult.data;

	const contact = await prisma.organisationContact.findFirst({where: {organisationId}, orderBy: {createdAt: "asc"}, select: {id: true, Organisation: {select: {name: true}}}});
	if (!contact) return NextResponse.json({error: "This NGO has no contact person"}, {status: 404});

	try {
		await prisma.organisationContact.update({where: {id: contact.id}, data: {phone, updatedAt: new Date()}});
	} catch (error) {
		// The phone column is unique
		if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({error: PHONE_TAKEN}, {status: 409});
		throw error;
	}

	await logAudit(actor, {action: "NGO_PHONE_CHANGED", entityType: "Organisation", entityId: organisationId, summary: `Changed the contact phone of ${contact.Organisation.name ?? "an NGO"}`});
	return NextResponse.json({success: true, phone}, {status: 200});
}
