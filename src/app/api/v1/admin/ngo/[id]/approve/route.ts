import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/../prisma/prisma";
import { getActiveUser } from "@/services/userService";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {notifyOrganisation} from "@/services/notificationService";
import {logAudit} from "@/services/auditService";
import {runInBackground} from "@/services/messaging/background";
import {emailNgoApproved} from "@/services/messaging/emails";
import {matchWaitingDonors} from "@/services/donorService";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const { user } = await getActiveUser();

  if (!hasAdminPermission(user, "ngos")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ngo = await prisma.organisation.findUnique({
    where: { id },
    include: { OrganisationContact: { select: { govtIdFilename: true }, take: 1 } },
  });

  if (!ngo) {
    return NextResponse.json({ error: "NGO not found" }, { status: 404 });
  }

  // Documents can be uploaded after sign-up, but both are needed before approval
  const missing = [!ngo.regCertFilename && "registration certificate", !ngo.OrganisationContact[0]?.govtIdFilename && "contact person's ID"].filter(Boolean);
  if (!ngo.approvedAt && missing.length) {
    return NextResponse.json({ error: `Can't approve yet: the ${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} missing. The NGO can upload ${missing.length > 1 ? "them" : "it"} from its awaiting-approval page.` }, { status: 400 });
  }

  const approvalTime = new Date();
  const approvalResult = await prisma.organisation.updateMany({
    where: {
      id,
      approvedAt: null,
    },
    data: {
      approvedAt: approvalTime,
    },
  });
  if (approvalResult.count === 0) {
    return NextResponse.json({ message: "Already approved" }, { status: 400 });
  }

  runInBackground(() => emailNgoApproved(id));

  await logAudit(user, { action: "NGO_APPROVED", entityType: "Organisation", entityId: id, summary: `Approved NGO ${ngo.name ?? id}` });

  await notifyOrganisation(id, {
    type: "NGO_APPROVED",
    title: "Your organisation is approved",
    message: "You can now see blood requests near you, manage donors and run camps.",
    link: "/ngo/dashboard",
  });

  // Donors on the waiting list in this NGO's areas now go to it for review
  await matchWaitingDonors(id);

  return NextResponse.json({ success: true }, { status: 200 });
}
