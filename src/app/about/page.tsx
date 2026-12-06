import type {Metadata} from "next";
import Link from "next/link";
import {AimOutlined, EyeOutlined, HeartOutlined, SafetyCertificateOutlined, TeamOutlined, ThunderboltOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import JoinLink from "@/components/Public/JoinLink";
import {getHomeData} from "@/services/homeService";
import {OPERATOR} from "@/data/Operator";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "About Us",
	description: "Why NearBlood exists, how it works, and the principles behind it: verified NGOs, local donors, free for patients and traceable donations.",
	alternates: {canonical: "/about"},
};

const PRINCIPLES = [
	{icon: <SafetyCertificateOutlined />, title: "Verified, Not Crowdsourced", text: "Every NGO is checked by our team before it can see a single request. Donors join through an NGO that knows them."},
	{icon: <AimOutlined />, title: "Local First", text: "Requests go to the NGOs covering the hospital's area, so help comes from people who can actually reach the patient in time."},
	{icon: <HeartOutlined />, title: "Free for Patients", text: "Families never pay to find blood. Thank-you donations to NGOs are optional and only offered after a request is fulfilled."},
	{icon: <EyeOutlined />, title: "Traceable", text: "Every step of a request is logged, and every certified donation gets a QR code anyone can verify."},
	{icon: <TeamOutlined />, title: "Recognising Donors", text: "Donors get certificates, a donation history and a place on the Wall of Heroes, so their generosity is seen."},
	{icon: <ThunderboltOutlined />, title: "Built for Emergencies", text: "Urgent requests, nearby alerts and WhatsApp updates keep everyone moving when every hour counts."},
];

export default async function AboutPage() {
	let stats = {ngos: 0, donors: 0, requestsFulfilled: 0, certificates: 0, areas: 0};
	try {
		stats = (await getHomeData()).stats;
	} catch {
		// Numbers are optional on this page
	}

	return (
		<PublicShell>
			<PageHero eyebrow="About NearBlood" title="No One Should Search for Blood Alone" description="NearBlood brings together the NGOs, clubs and volunteers who already run blood donation, and gives patients one trusted place to reach them." />

			{/* Story */}
			<section className="py-16 sm:py-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
					<div className="prose-nb text-lg">
						<h2 className="!mt-0">Why We Started</h2>
						<p>When a family needs blood urgently, they usually start calling: relatives, friends, social media groups, any number they can find. Help often exists close by. NGOs and blood donation clubs have willing donors on their lists, but there is no simple way to reach the right one in time.</p>
						<p>NearBlood connects those two sides. A request is shared with the verified NGOs that cover the hospital&apos;s area. They call donors they know and trust. The family follows every step, and once the donation is done, the donor receives a certificate that anyone can verify.</p>
						<h2>An initiative of {OPERATOR.name}</h2>
						<p>
							NearBlood is an initiative of{" "}
							<a href={OPERATOR.website} target="_blank" rel="noopener noreferrer">
								{OPERATOR.name}
							</a>
							, {OPERATOR.description}, which also runs school meal, library and flood-relief programmes. The foundation operates the platform, verifies NGOs and handles donations made through NearBlood. <Link href="/contact">Contact Us</Link>.
						</p>
						<h2>What We Are, and What We&apos;re Not</h2>
						<p>NearBlood is a coordination platform. We don&apos;t collect, test or store blood: that is always done by licensed blood banks and hospitals, who make every medical decision. We make sure the right people find each other quickly, and that the process stays honest and transparent.</p>
					</div>

					<div className="grid grid-cols-2 gap-4">
						{[
							{label: "Verified NGOs", value: stats.ngos},
							{label: "Registered Donors", value: stats.donors},
							{label: "Requests Fulfilled", value: stats.requestsFulfilled},
							{label: "Certificates Issued", value: stats.certificates},
						]
							.filter((item) => item.value > 0)
							.map((item, index, shown) => (
							<div key={item.label} className={`rounded-2xl bg-gray-50 border border-gray-100 p-6 ${shown.length % 2 === 1 && index === shown.length - 1 ? "col-span-2" : ""}`}>
								<div className="text-4xl font-bold font-display text-ink">{item.value}</div>
								<div className="text-gray-500 mt-1">{item.label}</div>
							</div>
						))}
						<div className="col-span-2 rounded-2xl bg-brand text-white p-6">
							<div className="font-display text-xl font-semibold">Our mission</div>
							<p className="mt-2 text-red-50">Make sure every patient in India can reach a willing, nearby blood donor through people they can trust.</p>
						</div>
					</div>
				</div>
			</section>

			{/* Principles */}
			<section className="py-16 sm:py-20 bg-gray-50">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="max-w-3xl mb-10">
						<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">What we stand for</div>
						<h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">Our Principles</h2>
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
						{PRINCIPLES.map((principle) => (
							<div key={principle.title} className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
								<div className="h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center text-lg !text-brand mb-4">{principle.icon}</div>
								<h3 className="text-lg font-semibold text-ink">{principle.title}</h3>
								<p className="mt-2 text-gray-600">{principle.text}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Join */}
			<section className="py-16 sm:py-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
					<JoinLink target="donor" href="/for-donors" label="Become a Donor" fallbackLabel="Learn More" className="group block w-full rounded-3xl !bg-brand p-8 sm:p-10 !text-white hover:!bg-brand-dark transition-colors" renderLabel={(text) => <div className="mt-6 font-semibold group-hover:translate-x-1 transition-transform">{text} →</div>}>
						<div className="text-sm font-semibold uppercase tracking-wider text-red-100">For Donors</div>
						<div className="mt-2 font-display text-2xl sm:text-3xl font-bold">Give Blood Where It&apos;s Needed Most</div>
					</JoinLink>
					<JoinLink target="ngo" href="/for-ngos" label="Register Your NGO" fallbackLabel="Learn More" className="group block w-full rounded-3xl !bg-ink p-8 sm:p-10 !text-white hover:!bg-night transition-colors" renderLabel={(text) => <div className="mt-6 font-semibold group-hover:translate-x-1 transition-transform">{text} →</div>}>
						<div className="text-sm font-semibold uppercase tracking-wider text-gray-400">For NGOs</div>
						<div className="mt-2 font-display text-2xl sm:text-3xl font-bold">Run Your Blood Donation Work in One Place</div>
					</JoinLink>
				</div>
			</section>
		</PublicShell>
	);
}
