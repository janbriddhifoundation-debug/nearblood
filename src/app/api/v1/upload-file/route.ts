import { PutObjectCommand } from "@aws-sdk/client-s3";
import { NextRequest, NextResponse } from "next/server";
import { createId } from "@paralleldrive/cuid2";
import { getErrorMessage } from "@/utils/getErrorMessage";
import s3 from "@/utils/s3Client";
import { getActiveUser } from "@/services/userService";
import { prisma } from "../../../../../prisma/prisma";
import { hasAdminPermission } from "@/utils/adminPermissions";
import { detectFileType } from "@/utils/detectFileType";
import { UPLOAD_RULES, UPLOAD_TYPE_KIND } from "@/data/Uploads";

const VALID_TYPES = Object.keys(UPLOAD_TYPE_KIND);

export async function POST(req: NextRequest) {
  try {
    const { error, response, user } = await getActiveUser();
    if (error) return response;

    let folder;
    const formData = await req.formData();
    const file = formData.get("file");
    const type = formData.get("type");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!type || typeof type !== "string" || !VALID_TYPES.includes(type)) {
      return NextResponse.json(
        { error: "Invalid or missing 'type'" },
        { status: 400 },
      );
    }

    const rule = UPLOAD_RULES[UPLOAD_TYPE_KIND[type]];

    if (file.size > rule.maxMb * 1024 * 1024) {
      return NextResponse.json({ error: `File is too large. The maximum size is ${rule.maxMb} MB.` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Trust the file's content, not its name or the browser's claimed type
    const detected = detectFileType(buffer);
    if (!detected || !rule.mimeTypes.includes(detected.mime)) {
      return NextResponse.json({ error: `This file type isn't supported here. Please upload ${rule.label}.` }, { status: 400 });
    }

    const filekey = `${createId()}.${detected.ext}`;

    if (type === "TEMP_NGO_REG_CERTIFICATE") {
      folder = "ngo-reg-certificate";
    } else if (type === "TEMP_NGO_CONTACT_ID_PROOF") {
      folder = "ngo-contact-id-proof";
    } else if (type === "TEMP_BLOOD_DONATION_PROOF") {
      folder = "donation-proof";
    } else if (type === "TEMP_DONOR_PHOTO") {
      folder = "donors";
    } else if (type === "TEMP_NGO_EVENT_IMAGE") {
      folder = "ngo-events";
    } else if (type === "TEMP_NGO_CANCELLED_CHEQUE") {
      folder = "ngo-bank-docs";
    } else if (type === "TEMP_NGO_LOGO") {
      folder = "ngo-logos";
    } else if (type === "TEMP_SITE_IMAGE") {
      folder = "site-content";
    } else if (type === "TEMP_COMPANY_LOGO") {
      folder = "company-logos";
    }

    // Public folders: only the right people may put files there
    if (type === "TEMP_NGO_LOGO" && user.role !== "ngo") {
      return NextResponse.json({ error: "Only NGOs can upload a logo" }, { status: 403 });
    }
    if (type === "TEMP_COMPANY_LOGO" && user.role !== "company") {
      return NextResponse.json({ error: "Only company accounts can upload a company logo" }, { status: 403 });
    }
    if (type === "TEMP_SITE_IMAGE" && !hasAdminPermission(user, "content")) {
      return NextResponse.json({ error: "Only admins can upload site images" }, { status: 403 });
    }

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: `${folder}/${filekey}`,
        Body: buffer,
        ContentType: detected.mime,
      }),
    );

    await prisma.upload.create({
      data: {
        userId: user.id,
        filekey,
        type,
      },
    });

    return NextResponse.json(
      {
        success: true,
        filekey,
        url: `${process.env.NEXT_PUBLIC_APP_URL}/api/s3/${folder}/${filekey}`,
      },
      { status: 200 },
    );
  } catch (error) {
    const errorMessage = getErrorMessage(error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
