import {NextRequest, NextResponse} from "next/server";
import {getActiveUser} from "@/services/userService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {prisma} from "../../../../../../prisma/prisma";
import {ngoRegSchema} from "@/validationSchema/NgoSchema";
import {createId} from "@paralleldrive/cuid2";
import {z} from "zod";
import {notifyAdmins} from "@/services/notificationService";
import {getPlatformSettings} from "@/services/settingsService";

// Registration
export async function POST(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;

		// Check if user is an NGO
		if (user?.role !== "ngo") {
			return NextResponse.json({error: "User is not an NGO"}, {status: 403});
		}

		// Check if user is already registered as an NGO
		const existingNgo = await prisma.organisation.findFirst({
			where: {
				userId: user.id,
			},
		});
		if (existingNgo) {
			return NextResponse.json({error: "User is already registered as an NGO"}, {status: 400});
		}

		const parsedData = await req.json();

		const validData = await ngoRegSchema.validate(parsedData, {abortEarly: false});

		const newNgo = await prisma.organisation.create({
			data: {
				name: validData?.name,
				type: validData?.type,
				regNo: validData?.regNo,
				estDate: validData?.estDate,
				address: validData?.address,
				website: validData?.website,
				regCertFilename: validData?.regCertFilename || null,
				userId: user.id,
				// Partner terms (incl. platform fee on donations) accepted at sign-up
				termsAcceptedAt: new Date(),
				termsVersion: (await getPlatformSettings()).ngoTermsVersion,
				whatsappOptIn: !!validData?.whatsappOptIn,
			},
		});

		const regionData = validData?.regionCovered?.map((item) => {
			return {
				id: createId(),
				organisationId: newNgo?.id,
				locationName: item?.location,
				latitude: Number(item?.lat),
				longitude: Number(item?.lon),
			};
		});

		if (regionData?.length > 0) {
			try {
				await Promise.all([
					...regionData.map(
						(region) =>
							prisma.$executeRaw`
                            INSERT INTO "OrganisationRegion" (
                                "id",
                                "organisationId",
                                "locationName",
                                "latitude",
                                "longitude",
                                "location"
                            )
                            VALUES (
                                ${region.id},
                                ${region.organisationId},
                                ${region.locationName},
                                ${region.latitude},
                                ${region.longitude},
                                ST_SetSRID(ST_MakePoint(${region.longitude}, ${region.latitude}), 4326)
                            )
                        `,
					),
					prisma.organisationContact.create({
						data: {
							name: validData?.contactName,
							designation: validData?.designation,
							email: validData?.email,
							phone: validData?.phone,
							govtIdFilename: validData?.govtIdFilename || null,
							organisationId: newNgo?.id,
						},
					}),
				]);
			} catch (error) {
				await Promise.all([
					prisma.organisationRegion.deleteMany({
						where: {
							organisationId: newNgo.id,
						},
					}),
					prisma.organisationContact.deleteMany({
						where: {
							organisationId: newNgo.id,
						},
					}),
				]);

				await prisma.organisation.delete({
					where: {
						id: newNgo.id,
					},
				});
				throw error;
			}
		}

		await notifyAdmins({
			type: "NGO_REGISTERED",
			title: "New NGO awaiting approval",
			message: `${validData.name} registered and is waiting for review.`,
			link: `/admin/ngo-management/${newNgo.id}`,
		});

		return NextResponse.json({success: true}, {status: 201});
	} catch (error) {
		console.error("Error in NGO registration:", error);
		const errorMessage = getErrorMessage(error);
		return NextResponse.json({error: errorMessage}, {status: 500});
	}
}

// Documents still needed before approval (shown on the awaiting-approval page)
async function findOwnPendingOrganisation(userId: string) {
	return prisma.organisation.findFirst({
		where: {userId},
		select: {id: true, name: true, approvedAt: true, regCertFilename: true, OrganisationContact: {select: {id: true, govtIdFilename: true}, take: 1}},
	});
}

export async function GET() {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (user.role !== "ngo") return NextResponse.json({error: "User is not an NGO"}, {status: 403});

		const organisation = await findOwnPendingOrganisation(user.id);
		if (!organisation) return NextResponse.json({error: "No NGO registration found"}, {status: 404});

		return NextResponse.json(
			{success: true, approved: !!organisation.approvedAt, missing: {regCert: !organisation.regCertFilename, govtId: !organisation.OrganisationContact[0]?.govtIdFilename}},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}

const documentSchema = z.object({document: z.enum(["regCert", "govtId"]), filekey: z.string().min(1)});

// Upload a document left out at sign-up. Only while the NGO is waiting for approval, and only files this user uploaded.
export async function PATCH(req: NextRequest) {
	try {
		const {error, response, user} = await getActiveUser();
		if (error) return response;
		if (user.role !== "ngo") return NextResponse.json({error: "User is not an NGO"}, {status: 403});

		const parsed = documentSchema.safeParse(await req.json());
		if (!parsed.success) {
			const flattened = parsed.error.flatten();
			return NextResponse.json({success: false, errors: flattened.fieldErrors, formErrors: flattened.formErrors}, {status: 400});
		}
		const {document, filekey} = parsed.data;

		const [organisation, upload] = await Promise.all([
			findOwnPendingOrganisation(user.id),
			prisma.upload.findFirst({where: {userId: user.id, filekey, type: document === "regCert" ? "TEMP_NGO_REG_CERTIFICATE" : "TEMP_NGO_CONTACT_ID_PROOF"}, select: {id: true}}),
		]);
		if (!organisation) return NextResponse.json({error: "No NGO registration found"}, {status: 404});
		if (organisation.approvedAt) return NextResponse.json({error: "Your NGO is already approved. Update documents from your profile."}, {status: 400});
		if (!upload) return NextResponse.json({error: "Upload the file first"}, {status: 400});

		if (document === "regCert") {
			await prisma.organisation.update({where: {id: organisation.id}, data: {regCertFilename: filekey}});
		} else if (organisation.OrganisationContact[0]) {
			await prisma.organisationContact.update({where: {id: organisation.OrganisationContact[0].id}, data: {govtIdFilename: filekey}});
		} else {
			return NextResponse.json({error: "No contact person found for your NGO"}, {status: 400});
		}

		await notifyAdmins({
			type: "NGO_REGISTERED",
			title: "NGO uploaded a document",
			message: `${organisation.name ?? "An NGO"} uploaded its ${document === "regCert" ? "registration certificate" : "contact person's ID"}.`,
			link: `/admin/ngo-management/${organisation.id}`,
		});

		return NextResponse.json({success: true}, {status: 200});
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
