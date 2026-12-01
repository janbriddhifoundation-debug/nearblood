import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {CheckCircleFilled, EnvironmentOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import NgoLogo from "@/components/Home/NgoLogo";
import JoinNgoButton from "@/components/Public/JoinNgoButton";
import {BenefitPanel, DONOR_BENEFITS} from "@/components/Public/Benefits";
import {getPublicNgo} from "@/services/publicNgoService";

export const dynamic = "force-dynamic";

type PageProps = {params: Promise<{id: string}>};

async function loadNgo(id: string) {
	try {
		return await getPublicNgo(id);
	} catch (error) {
		console.error("Join page NGO failed to load:", error);
		return null;
	}
}

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) return {title: "NGO not found", robots: {index: false}};
	const title = `Become a blood donor with ${ngo.name}`;
	const description = `${ngo.name} invites you to join as a blood donor on NearBlood. They contact you only when someone nearby needs your blood group.`;
	// Invite links are shared, not searched for: the NGO profile is the page search engines should show
	return {title, description, alternates: {canonical: `/ngos/${id}`}, robots: {index: false, follow: true}};
}

const STEPS = [
	{title: "Sign in with Google", text: "Choose \"Donor\" when we ask what you'd like to do."},
	{title: "Add your details", text: "Blood group, phone and your area. It takes about two minutes."},
	{title: "Get approved", text: "The NGO checks your details and adds you to its donor list."},
];

export default async function JoinNgoPage({params}: PageProps) {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) notFound();

	return (
		<PublicShell>
			<section className="bg-gray-50 py-12 sm:py-16">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
					<div className="lg:col-span-2 rounded-2xl bg-white border border-gray-100 shadow-sm p-6 sm:p-10">
						<div className="flex items-center gap-4">
							<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} size={72} />
							<div className="min-w-0">
								<div className="text-sm font-semibold uppercase tracking-wider text-brand">You&apos;re invited</div>
								<div className="font-display text-xl sm:text-2xl font-semibold text-ink break-words">{ngo.name}</div>
								{ngo.areas.length > 0 && (
									<div className="mt-1 text-sm text-gray-500 flex items-center gap-1.5">
										<EnvironmentOutlined /> {ngo.areas.slice(0, 3).join(" · ")}
									</div>
								)}
							</div>
						</div>

						<h1 className="mt-8 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">Become a blood donor with {ngo.name}</h1>
						<p className="mt-3 text-lg text-gray-600">Join their donor list on NearBlood. They&apos;ll contact you only when a patient near you needs your blood group, and every donation gets a certificate anyone can verify.</p>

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
							<JoinNgoButton organisationId={ngo.id} ngoName={ngo.name} />
							<Link href={`/ngos/${ngo.id}`} className="text-sm font-medium">
								About {ngo.name}
							</Link>
						</div>

						<ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
							{["Free to join", "Verified NGO", "Pause any time"].map((point) => (
								<li key={point} className="flex items-center gap-2">
									<CheckCircleFilled className="!text-green-500" /> {point}
								</li>
							))}
						</ul>
					</div>

					<div className="lg:sticky lg:top-24">
						<BenefitPanel title="What you get as a donor" benefits={DONOR_BENEFITS.slice(0, 5)} footer="Donation is always voluntary. You can pause or leave at any time." />
					</div>
				</div>
			</section>
		</PublicShell>
	);
}
