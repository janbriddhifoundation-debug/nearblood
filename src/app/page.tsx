import type {Metadata} from "next";
import {Poppins} from "next/font/google";
import HomeView from "@/views/HomeView";
import {getHomeData, THomeData} from "@/services/homeService";

// Brand typeface (brand kit: Poppins) for the public site
const poppins = Poppins({subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap"});

// Live counts and lists; the data itself is cached for 5 minutes in getHomeData
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "NearBlood | Find blood donors and verified NGOs near you",
	description: "NearBlood connects patients with verified NGOs and blood donors in their area. Request blood, register as a donor, join blood donation camps and verify donation certificates.",
	openGraph: {
		title: "NearBlood | Find blood donors and verified NGOs near you",
		description: "Connecting patients with verified NGOs and blood donors near them.",
		images: [{url: "/brand/nearblood-logo-horizontal-light-2000.png", width: 2000, height: 487, alt: "NearBlood"}],
		type: "website",
	},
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
		<div className={poppins.variable}>
			<HomeView data={data} />
		</div>
	);
}
