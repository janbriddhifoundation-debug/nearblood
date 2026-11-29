import type {Metadata} from "next";
import Link from "next/link";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import NgoDirectory from "@/components/Public/NgoDirectory";
import {getPublicNgos, TPublicNgo} from "@/services/publicNgoService";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Verified blood donation NGOs",
	description: "Find verified NGOs, clubs and organisations running blood donation in your area on NearBlood.",
	alternates: {canonical: "/ngos"},
};

export default async function NgosPage() {
	let ngos: TPublicNgo[] = [];
	try {
		ngos = await getPublicNgos();
	} catch (error) {
		console.error("NGO directory failed to load:", error);
	}

	return (
		<PublicShell>
			<PageHero eyebrow="NGO directory" title="Verified NGOs on NearBlood" description="Every organisation here was checked by our team: registration documents, a responsible contact person, and the areas they serve.">
				<Link href="/for-ngos" className="inline-flex items-center rounded-lg !bg-white px-5 py-3 font-semibold !text-brand hover:!bg-gray-100 transition-colors">
					Register your NGO
				</Link>
			</PageHero>
			<section className="py-12 sm:py-16 bg-gray-50">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<NgoDirectory ngos={ngos} />
				</div>
			</section>
		</PublicShell>
	);
}
