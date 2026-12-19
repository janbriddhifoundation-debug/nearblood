import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import dayjs from "dayjs";
import {CheckCircleFilled, EnvironmentOutlined, GlobalOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import JoinLink, {JoinOnly} from "@/components/Public/JoinLink";
import NgoLogo from "@/components/Home/NgoLogo";
import CampsSection from "@/components/Home/CampsSection";
import AreasMap from "@/components/Public/AreasMap";
import {BLOOD_GROUPS} from "@/data/Others";
import {getPublicNgo} from "@/services/publicNgoService";
import JsonLd from "@/components/Seo/JsonLd";
import {absoluteUrl, breadcrumbJsonLd, SITE_URL} from "@/data/Seo";
import {formatNgoType} from "@/data/Ngo";

export const dynamic = "force-dynamic";

type PageProps = {params: Promise<{id: string}>};

async function loadNgo(id: string) {
	try {
		return await getPublicNgo(id);
	} catch (error) {
		console.error("NGO profile failed to load:", error);
		return null;
	}
}

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) return {title: "NGO Not Found", robots: {index: false}};
	const title = `${ngo.name}: blood donation NGO`;
	const description = `${ngo.name} is a verified blood donation NGO on NearBlood${ngo.areas.length ? ` working in ${ngo.areas.slice(0, 3).join(", ")}` : ""}. See its donors, camps and how to donate blood with them.`;
	return {
		title,
		description,
		alternates: {canonical: `/ngos/${id}`},
		// Its own logo when it has one, otherwise the site-wide share card
		...(ngo.logoUrl ? {openGraph: {title, description, url: `/ngos/${id}`, images: [{url: ngo.logoUrl, alt: `${ngo.name} logo`}]}} : {}),
	};
}

export default async function NgoProfilePage({params}: PageProps) {
	const {id} = await params;
	const ngo = await loadNgo(id);
	if (!ngo) notFound();

	// Zeros read as "inactive", so only numbers above zero are shown; a new NGO gets a "New partner" badge instead
	const stats = [
		{label: "Active Donors", value: ngo.stats.activeDonors},
		{label: "Requests Served", value: ngo.stats.requestsServed},
		{label: "Certified Donations", value: ngo.stats.donations},
		{label: "Camps Held", value: ngo.stats.campsHeld},
	].filter((stat) => stat.value > 0);
	const hasDonorChart = Object.values(ngo.bloodGroups).some((count) => count > 0);
	const maxBloodGroup = Math.max(1, ...Object.values(ngo.bloodGroups));
	const websiteUrl = ngo.website ? (ngo.website.startsWith("http") ? ngo.website : `https://${ngo.website}`) : null;

	const pageUrl = `${SITE_URL}/ngos/${id}`;
	const ngoJsonLd = {
		"@context": "https://schema.org",
		"@type": "NGO",
		"@id": `${pageUrl}#ngo`,
		name: ngo.name,
		url: pageUrl,
		...(ngo.logoUrl ? {logo: absoluteUrl(ngo.logoUrl)} : {}),
		...(websiteUrl ? {sameAs: [websiteUrl]} : {}),
		...(ngo.established ? {foundingDate: ngo.established} : {}),
		...(ngo.address ? {address: {"@type": "PostalAddress", streetAddress: ngo.address, addressCountry: "IN"}} : {}),
		...(ngo.areas.length ? {areaServed: ngo.areas.map((area) => ({"@type": "Place", name: area}))} : {}),
		memberOf: {"@id": `${SITE_URL}/#organization`},
	};

	return (
		<PublicShell>
			<JsonLd
				data={[
					ngoJsonLd,
					breadcrumbJsonLd([
						{name: "Home", path: "/"},
						{name: "NGOs", path: "/ngos"},
						{name: ngo.name ?? "NGO", path: `/ngos/${id}`},
					]),
				]}
			/>
			{/* Header */}
			<section className="bg-gray-50 border-b border-gray-100">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
					<Link href="/ngos" className="text-sm !text-gray-500 hover:!text-brand">
						← All NGOs
					</Link>
					<div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-5">
						<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} size={88} />
						<div className="min-w-0">
							<h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">{ngo.name}</h1>
							<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600">
								<span className="inline-flex items-center gap-1.5 text-green-700 font-medium">
									<CheckCircleFilled /> Verified by NearBlood
								</span>
								{stats.length === 0 && <span className="rounded-full bg-brand-soft text-brand px-2.5 py-0.5 text-xs font-semibold">New partner</span>}
								{ngo.type && <span>{formatNgoType(ngo.type)}</span>}
								{ngo.established && <span>Est. {ngo.established}</span>}
								{ngo.memberSince && <span>On NearBlood since {dayjs(ngo.memberSince).format("MMM YYYY")}</span>}
							</div>
						</div>
						<div className="sm:ml-auto flex flex-wrap gap-3">
							<JoinLink
								target="donor"
								href={`/join/${ngo.id}`}
								label="Donate Blood with Us"
								className="inline-flex items-center rounded-lg !bg-brand px-5 py-3 font-semibold !text-white hover:!bg-brand-dark transition-colors"
							/>
							{websiteUrl && (
								<a
									href={websiteUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-2 rounded-lg border border-gray-200 !bg-white px-5 py-3 font-semibold !text-ink hover:border-gray-300">
									<GlobalOutlined /> Website
								</a>
							)}
						</div>
					</div>
				</div>
			</section>

			{/* Numbers (only the ones above zero) */}
			<section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 ${stats.length ? "" : "hidden"}`}>
				<div className={`grid grid-cols-2 gap-4 ${stats.length >= 4 ? "lg:grid-cols-4" : stats.length === 3 ? "lg:grid-cols-3" : ""}`}>
					{stats.map((stat) => (
						<div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
							<div className="text-3xl font-bold font-display text-ink">{stat.value}</div>
							<div className="text-sm text-gray-500 mt-1">{stat.label}</div>
						</div>
					))}
				</div>
			</section>

			{/* Areas + donors by blood group */}
			<section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 ${stats.length ? "" : "pt-10"}`}>
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					<div className={`${hasDonorChart ? "lg:col-span-2" : "lg:col-span-3"} rounded-2xl border border-gray-100 bg-white shadow-sm p-5 sm:p-6`}>
						<h2 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
							<EnvironmentOutlined className="!text-brand" /> Areas covered
						</h2>
						<div className="flex flex-wrap gap-2 mb-5">
							{ngo.areas.length ? (
								ngo.areas.map((area) => (
									<span key={area} className="rounded-full bg-brand-soft text-brand px-3 py-1 text-sm font-medium">
										{area}
									</span>
								))
							) : (
								<span className="text-gray-500">Not listed</span>
							)}
						</div>
						{ngo.mapPoints.length > 0 && (
							<div className="h-[300px] rounded-2xl overflow-hidden border border-gray-100">
								<AreasMap points={ngo.mapPoints} />
							</div>
						)}
						{!hasDonorChart && ngo.address && <p className="mt-5 pt-4 border-t border-gray-100 text-sm text-gray-500">{ngo.address}</p>}
					</div>

					<div className={`${hasDonorChart ? "" : "hidden"} rounded-2xl border border-gray-100 bg-white shadow-sm p-5 sm:p-6`}>
						<h2 className="text-lg font-semibold text-ink mb-4">Donors by Blood Group</h2>
						<ul className="space-y-2.5">
							{BLOOD_GROUPS.map((group) => {
								const count = ngo.bloodGroups[group] ?? 0;
								return (
									<li key={group} className="flex items-center gap-3 text-sm">
										<span className="w-9 font-semibold text-ink">{group}</span>
										<span className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
											<span className="block h-full rounded-full bg-brand" style={{width: `${(count / maxBloodGroup) * 100}%`}} />
										</span>
										<span className="w-6 text-right text-gray-500">{count}</span>
									</li>
								);
							})}
						</ul>
						{ngo.address && <p className="mt-6 pt-4 border-t border-gray-100 text-sm text-gray-500">{ngo.address}</p>}
					</div>
				</div>
			</section>

			{ngo.upcomingCamps.length > 0 && <CampsSection camps={ngo.upcomingCamps} isNearby={false} />}

			{/* Call to action (only for people who can still join as a donor) */}
			<JoinOnly target="donor">
				<section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
					<div className="rounded-3xl bg-ink px-6 py-10 sm:px-12 text-center">
						<h2 className="text-2xl sm:text-3xl font-bold text-white">Live near {ngo.areas[0] ?? ngo.name}?</h2>
						<p className="mt-3 text-gray-300 max-w-xl mx-auto">Register as a donor and choose {ngo.name}. They&apos;ll reach out when someone nearby needs your blood group.</p>
						<JoinLink
							target="donor"
							href={`/join/${ngo.id}`}
							label="Become a Donor"
							className="mt-6 inline-flex items-center rounded-lg !bg-brand px-6 py-3 font-semibold !text-white hover:!bg-brand-dark transition-colors"
						/>
					</div>
				</section>
			</JoinOnly>
		</PublicShell>
	);
}
