import type {Metadata} from "next";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import JoinLink from "@/components/Public/JoinLink";
import NgoDirectory from "@/components/Public/NgoDirectory";
import {getPublicNgos, TPublicNgo} from "@/services/publicNgoService";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Blood Donation NGOs Near You",
	description: "Find verified blood donation NGOs, blood donor clubs and volunteer groups near you, the locations they serve and their upcoming blood donation camps.",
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
			<PageHero eyebrow="NGO Directory" title="Verified NGOs on NearBlood" description="Every organisation here was checked by our team: registration documents, a responsible contact person, and the areas they serve.">
				<JoinLink target="ngo" href="/for-ngos" label="Register Your NGO" className="inline-flex items-center rounded-lg !bg-white px-5 py-3 font-semibold !text-brand hover:!bg-gray-100 transition-colors" />
			</PageHero>
			<section className="py-12 sm:py-16 bg-gray-50">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<NgoDirectory ngos={ngos} />
				</div>
			</section>
		</PublicShell>
	);
}
