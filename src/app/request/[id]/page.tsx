import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {CheckCircleFilled, EnvironmentOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import NgoLogo from "@/components/Home/NgoLogo";
import RequestNgoButton from "@/components/Public/RequestNgoButton";
import {getPublicNgo} from "@/services/publicNgoService";

export const dynamic = "force-dynamic";

type PageProps = {params: Promise<{id: string}>};

async function loadNgo(id: string) {
	try {
		return await getPublicNgo(id);
	} catch (error) {
		console.error("Request page NGO failed to load:", error);
		return null;
	}
}

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) return {title: "NGO Not Found", robots: {index: false}};
	// Shared directly by the NGO, not searched for: the NGO profile is the page search engines should show
	return {
		title: `Request blood from ${ngo.name}`,
		description: `Need blood for a patient? Send your request straight to ${ngo.name} on NearBlood.`,
		alternates: {canonical: `/ngos/${id}`},
		robots: {index: false, follow: true},
	};
}

const STEPS = [
	{title: "Sign In", text: "Use your Google account. It takes a few seconds."},
	{title: "Add the Details", text: "Patient, hospital, blood group and your phone number."},
	{title: "The NGO Calls You", text: "They look for matching donors and contact you."},
];

export default async function RequestNgoPage({params}: PageProps) {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) notFound();

	return (
		<PublicShell>
			<section className="bg-gray-50 py-12 sm:py-16">
				<div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-6 sm:p-10">
						<div className="flex items-center gap-4">
							<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} size={72} />
							<div className="min-w-0">
								<div className="text-sm font-semibold uppercase tracking-wider text-brand">Need blood?</div>
								<div className="font-display text-xl sm:text-2xl font-semibold text-ink break-words">{ngo.name}</div>
								{ngo.areas.length > 0 && (
									<div className="mt-1 text-sm text-gray-500 flex items-center gap-1.5">
										<EnvironmentOutlined /> {ngo.areas.slice(0, 3).join(" · ")}
									</div>
								)}
							</div>
						</div>

						<h1 className="!mt-8 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">Request blood from {ngo.name}</h1>
						<p className="mt-3 text-lg text-gray-600">Your request goes straight to this NGO. If it&apos;s an emergency, please also ask the hospital&apos;s blood bank.</p>

						<ol className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
							{STEPS.map((step, index) => (
								<li key={step.title} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
									<div className="h-8 w-8 rounded-full bg-brand text-white font-semibold flex items-center justify-center">{index + 1}</div>
									<div className="mt-3 font-semibold text-ink">{step.title}</div>
									<div className="mt-1 text-sm text-gray-600">{step.text}</div>
								</li>
							))}
						</ol>

						<div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
							<RequestNgoButton organisationId={ngo.id} />
							<Link href={`/ngos/${ngo.id}`} className="text-sm font-medium">
								About {ngo.name}
							</Link>
						</div>

						<ul className="!mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
							{["Free for patients", "Verified NGO", "About 2 minutes"].map((point) => (
								<li key={point} className="flex items-center gap-2">
									<CheckCircleFilled className="!text-green-500" /> {point}
								</li>
							))}
						</ul>
					</div>
				</div>
			</section>
		</PublicShell>
	);
}
