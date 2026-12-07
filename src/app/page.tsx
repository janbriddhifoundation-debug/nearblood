import type {Metadata} from "next";
import HomeView from "@/views/HomeView";
import JsonLd from "@/components/Seo/JsonLd";
import {HOME_FAQS} from "@/data/Faqs";
import {faqJsonLd, organizationJsonLd, websiteJsonLd} from "@/data/Seo";
import {getHomeData, THomeData} from "@/services/homeService";

// Live counts and lists; the data itself is cached for 5 minutes in getHomeData
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: {absolute: "Find Blood Donors Near You | Request Blood Free | NearBlood"},
	description: "Need blood urgently? NearBlood finds blood donors near the hospital through verified NGOs. Request blood free for a patient, become a blood donor, or join a blood donation camp near you.",
	alternates: {canonical: "/"},
};

// If the database is unreachable the page still renders, just without live numbers
const EMPTY_HOME_DATA: THomeData = {
	stats: {ngos: 0, donors: 0, requestsFulfilled: 0, certificates: 0, areas: 0},
	leaderboard: {allTime: [], thisMonth: []},
	heroes: {donors: [], ngos: []},
	testimonials: [],
	supporters: [],
	mapPoints: [],
	camps: [],
	settings: {requestsEnabled: false, supportEmail: "", supportPhone: ""},
	generatedAt: new Date(0).toISOString(),
};

export default async function Home() {
	let data = EMPTY_HOME_DATA;
	try {
		data = await getHomeData();
	} catch (error) {
		console.error("Home page data failed to load:", error);
	}

	return (
		<>
			<JsonLd data={[organizationJsonLd({email: data.settings.supportEmail, phone: data.settings.supportPhone}), websiteJsonLd(), faqJsonLd(HOME_FAQS)]} />
			<HomeView data={data} />
		</>
	);
}
