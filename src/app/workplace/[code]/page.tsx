import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {HeartFilled, SafetyCertificateOutlined, TeamOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import NgoLogo from "@/components/Home/NgoLogo";
import WorkplaceJoinPanel from "@/components/Workplace/WorkplaceJoinPanel";
import {getInviteCompany} from "@/services/publicCompanyService";
import {possessive} from "@/data/Company";

export const dynamic = "force-dynamic";

type PageProps = {params: Promise<{code: string}>};

async function loadCompany(code: string) {
	try {
		return await getInviteCompany(code);
	} catch (error) {
		console.error("Workplace invite failed to load:", error);
		return null;
	}
}

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
	const {code} = await params;
	const company = await loadCompany(code);
	if (!company) return {title: "Invite Not Found", robots: {index: false}};
	// Private invite links: never indexed
	return {title: `Join ${possessive(company.name)} blood donor programme`, description: `${company.name} invites employees to become blood donors on NearBlood.`, robots: {index: false, follow: false}};
}

const POINTS = [
	{icon: <HeartFilled />, title: "Save Lives Near You", text: "You're contacted only when a patient near you needs your blood group. You can say no any time."},
	{icon: <TeamOutlined />, title: "Donate With Your Colleagues", text: "Office camps and your company's totals make giving blood a team effort."},
	{icon: <SafetyCertificateOutlined />, title: "Certificate for Every Donation", text: "Verifiable online, with your company's logo next to NearBlood's."},
];

export default async function WorkplaceInvitePage({params}: PageProps) {
	const {code} = await params;
	const company = await loadCompany(code);
	if (!company) notFound();

	return (
		<PublicShell>
			<section className="bg-gray-50 py-12 sm:py-16">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
					<div className="lg:col-span-2 rounded-2xl bg-white border border-gray-100 shadow-sm p-6 sm:p-10">
						<div className="flex items-center gap-4">
							<NgoLogo name={company.name} logoUrl={company.logoUrl} size={72} />
							<div className="min-w-0">
								<div className="text-sm font-semibold uppercase tracking-wider text-brand">Employee blood donor programme</div>
								<div className="font-display text-xl sm:text-2xl font-semibold text-ink break-words">{company.name}</div>
							</div>
						</div>
						<h1 className="mt-8 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">Become a blood donor with your colleagues at {company.name}</h1>
						<p className="mt-3 text-lg text-gray-600">Join in two minutes. After joining you&apos;ll add your blood group and area, and a verified NGO near you approves you as a donor.</p>
						<div className="mt-8">
							<WorkplaceJoinPanel inviteCode={code} company={company} />
						</div>
					</div>
					<ul className="m-0 p-0 list-none space-y-4">
						{POINTS.map((point) => (
							<li key={point.title} className="rounded-2xl bg-white border border-gray-100 p-5 flex gap-4">
								<span className="flex-none h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center !text-brand text-lg">{point.icon}</span>
								<span>
									<span className="block font-semibold text-ink">{point.title}</span>
									<span className="block text-sm text-gray-600 mt-1">{point.text}</span>
								</span>
							</li>
						))}
					</ul>
				</div>
			</section>
		</PublicShell>
	);
}
