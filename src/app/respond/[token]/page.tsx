import type {Metadata} from "next";
import dayjs from "dayjs";
import {CalendarOutlined, EnvironmentOutlined, MedicineBoxOutlined} from "@ant-design/icons";
import {prisma} from "../../../../prisma/prisma";
import PublicShell from "@/components/Public/PublicShell";
import DonorAnswer from "@/components/Public/DonorAnswer";
import {isOpenRequest} from "@/data/RequestStatus";

export const dynamic = "force-dynamic";
// Private link: not indexed, and the address isn't passed on to other sites
export const metadata: Metadata = {title: "Can You Donate Blood?", robots: {index: false, follow: false}, referrer: "no-referrer"};

type PageProps = {params: Promise<{token: string}>; searchParams: Promise<{answer?: string}>};

// Hospital, blood group and time only. Never the patient's name or the family's phone number.
const loadAsk = (token: string) =>
	prisma.donorAsk.findUnique({
		where: {token},
		select: {
			status: true,
			donorId: true,
			Donor: {select: {name: true}},
			Organisation: {select: {name: true}},
			Request: {
				select: {bloodGroup: true, units: true, hospital: true, locationName: true, requirementDate: true, RequestDonors: {select: {donorId: true}}, RequestActivity: {select: {activity: true}, orderBy: {createdAt: "desc"}, take: 1}},
			},
		},
	});

const Message = ({title, text}: {title: string; text: string}) => (
	<>
		<h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">{title}</h1>
		<p className="mt-3 mb-0 text-lg text-gray-600">{text}</p>
	</>
);

export default async function RespondPage({params, searchParams}: PageProps) {
	const [{token}, {answer}] = await Promise.all([params, searchParams]);
	const ask = await loadAsk(token);
	const request = ask?.Request;
	const ngoName = ask?.Organisation.name ?? "Your NGO";

	const content = () => {
		if (!ask || !request) return <Message title="This link is no longer active" text="The request may have changed. If your NGO still needs you, they will send a new message." />;
		if (request.RequestDonors.some((row) => row.donorId === ask.donorId)) return <Message title="You're confirmed to donate" text={`Thank you! If you can't make it to ${request.hospital ?? "the hospital"}, please tell ${ngoName} as soon as possible.`} />;
		if (!isOpenRequest(request.RequestActivity[0]?.activity)) return <Message title="This request is closed" text="Thank you for being ready to help. Your NGO will contact you when someone needs your blood group again." />;

		return (
			<>
				<div className="text-sm font-semibold uppercase tracking-wider text-brand">{ngoName} is asking</div>
				<h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">{ask.Donor.name ? `${ask.Donor.name.split(" ")[0]}, can you donate blood?` : "Can you donate blood?"}</h1>
				<div className="mt-6 rounded-xl border border-gray-100 bg-gray-50 p-5 space-y-3 text-gray-700">
					<div className="flex items-center gap-3">
						<span className="rounded-lg bg-brand text-white font-bold px-3 py-1">{request.bloodGroup}</span>
						<span className="font-medium">
							{request.units} unit{request.units === 1 ? "" : "s"} needed
						</span>
					</div>
					<div className="flex gap-3">
						<MedicineBoxOutlined className="mt-1" /> {request.hospital}
					</div>
					<div className="flex gap-3">
						<EnvironmentOutlined className="mt-1" /> {(request.locationName ?? "").split(",").slice(0, 3).join(",")}
					</div>
					<div className="flex gap-3">
						<CalendarOutlined className="mt-1" /> {request.requirementDate ? `By ${dayjs(request.requirementDate).format("ddd D MMM, h:mm A")}` : "As soon as possible"}
					</div>
				</div>
				<DonorAnswer token={token} ngoName={ngoName} initialStatus={ask.status} suggested={answer === "yes" || answer === "no" ? answer : null} />
			</>
		);
	};

	return (
		<PublicShell>
			<section className="bg-gray-50 py-12 sm:py-16">
				<div className="max-w-2xl mx-auto px-4 sm:px-6">
					<div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 sm:p-10">{content()}</div>
				</div>
			</section>
		</PublicShell>
	);
}
