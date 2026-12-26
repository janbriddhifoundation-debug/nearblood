import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../../prisma/prisma";
import {requireAdmin} from "@/services/userService";
import {getRequestAttention, getRequestNgoCoverage} from "@/services/requestMonitorService";
import {getRequestMessageRows} from "@/services/requestMessageLogService";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {hasAdminPermission} from "@/utils/adminPermissions";

type RouteParams = {params: Promise<{id: string}>};

const VIEW_EVENTS = ["NGO_VIEWED", "DONORS_VIEWED", "DONOR_ASKED", "DONOR_CONFIRMED"];

// Everything about one request: details, full history, who was told what, and which NGOs can help
export async function GET(_req: NextRequest, {params}: RouteParams) {
	try {
		const {error, response} = await requireAdmin("requests");
		if (error) return response;

		const {id} = await params;
		const request = await prisma.request.findUnique({
			where: {id},
			include: {
				user: {select: {id: true, name: true, email: true, phone: true, whatsappOptIn: true}},
				Organisation: {select: {id: true, name: true}},
				AssignedTo: {select: {id: true, name: true}},
				RequestActivity: {orderBy: {createdAt: "desc"}, take: 1, select: {activity: true, createdAt: true}},
				Events: {orderBy: [{createdAt: "asc"}, {id: "asc"}]},
				DonorAsks: {select: {donorId: true, organisationId: true, status: true, askedAt: true, respondedAt: true}},
				RequestDonors: {select: {donorId: true, organisationId: true, donated: true, createdAt: true, DonationCertificate: {select: {certificateNumber: true, revokedAt: true}}}},
			},
		});
		if (!request) return NextResponse.json({error: "Request not found"}, {status: 404});

		const {Events, DonorAsks, RequestDonors, RequestActivity, ...details} = request;
		const unique = (values: (string | null)[]) => [...new Set(values.filter((value): value is string => !!value))];
		const donorIds = unique([...Events, ...DonorAsks, ...RequestDonors].map((row) => row.donorId));
		const ngoIds = unique([...Events, ...DonorAsks, ...RequestDonors].map((row) => row.organisationId).concat(request.organisationId));

		const [ngos, donors, actors, coverage, attention, staff] = await Promise.all([
			prisma.organisation.findMany({where: {id: {in: ngoIds}}, select: {id: true, name: true, userId: true}}),
			prisma.donor.findMany({where: {id: {in: donorIds}}, select: {id: true, name: true, phone: true, bloodGroup: true, userId: true}}),
			prisma.user.findMany({where: {id: {in: unique(Events.map((event) => event.actorId))}}, select: {id: true, name: true}}),
			getRequestNgoCoverage(id),
			getRequestAttention(id),
			prisma.user.findMany({where: {role: "admin", status: "active"}, orderBy: {name: "asc"}, select: {id: true, name: true, email: true, role: true, staffRole: true}}),
		]);
		const ngoMap = new Map(ngos.map((ngo) => [ngo.id, ngo]));
		const donorMap = new Map(donors.map((donor) => [donor.id, donor]));
		const actorMap = new Map(actors.map((actor) => [actor.id, actor.name]));
		const messages = await getRequestMessageRows(id, {requester: request.user, ngos: ngoMap, donors: donorMap});

		// When each NGO was last alerted and first looked at it after that
		const lastOf = (organisationId: string, types: string[]) => Events.filter((event) => event.organisationId === organisationId && types.includes(event.type)).at(-1)?.createdAt ?? null;

		return NextResponse.json(
			{
				success: true,
				data: {
					request: {...details, location: undefined, status: RequestActivity[0]?.activity ?? null, statusAt: RequestActivity[0]?.createdAt ?? null},
					attention,
					events: Events.map((event) => ({
						id: event.id,
						type: event.type,
						at: event.createdAt,
						actorType: event.actorType,
						actorName: event.actorId ? (actorMap.get(event.actorId) ?? null) : null,
						ngo: event.organisationId ? (ngoMap.get(event.organisationId)?.name ?? "An NGO") : null,
						donor: event.donorId ? (donorMap.get(event.donorId)?.name ?? "A donor") : null,
						detail: event.detail,
					})),
					messages,
					donors: donorIds
						.map((donorId) => {
							const donor = donorMap.get(donorId);
							const ask = DonorAsks.find((row) => row.donorId === donorId);
							const confirmed = RequestDonors.find((row) => row.donorId === donorId);
							return {
								id: donorId,
								name: donor?.name ?? null,
								phone: donor?.phone ?? null,
								bloodGroup: donor?.bloodGroup ?? null,
								ngo: ngoMap.get(confirmed?.organisationId ?? ask?.organisationId ?? "")?.name ?? null,
								askStatus: ask?.status ?? null,
								confirmed: !!confirmed,
								donated: confirmed?.donated ?? null,
								certificateNumber: confirmed?.DonationCertificate && !confirmed.DonationCertificate.revokedAt ? confirmed.DonationCertificate.certificateNumber : null,
							};
						})
						.filter((donor) => donor.askStatus || donor.confirmed),
					ngos: coverage.map((ngo) => ({...ngo, alertedAt: lastOf(ngo.id, ["NGO_ALERTED", "NGO_REMINDED"]), viewedAt: lastOf(ngo.id, VIEW_EVENTS)})),
					staff: staff.filter((member) => hasAdminPermission(member, "requests")).map(({id: staffId, name, email}) => ({id: staffId, name: name ?? email})),
				},
			},
			{status: 200},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
