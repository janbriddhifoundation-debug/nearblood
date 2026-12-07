"use client";

import React from "react";
import HomeHeader from "@/components/Home/HomeHeader";
import HeroSection from "@/components/Home/HeroSection";
import StatsSection from "@/components/Home/StatsSection";
import HowItWorksSection from "@/components/Home/HowItWorksSection";
import NgosSection from "@/components/Home/NgosSection";
import CampsSection from "@/components/Home/CampsSection";
import PresenceSection from "@/components/Home/PresenceSection";
import HeroesSection from "@/components/Home/HeroesSection";
import TestimonialsSection from "@/components/Home/TestimonialsSection";
import VerifyAndSupportersSection from "@/components/Home/VerifyAndSupportersSection";
import FaqSection from "@/components/Home/FaqSection";
import HomeFooter from "@/components/Home/HomeFooter";
import StickyRequestButton from "@/components/Public/StickyRequestButton";
import {useLocationStore} from "@/stores/useLocationStore";
import type {THomeData} from "@/services/homeService";

// Public home page. Server-loaded data (cached) + an optional "near you" search using the browser's location.
const HomeView = ({data}: {data: THomeData}) => {
	// Location is shared with the top bar (asked for on page load); see stores/useLocationStore
	const {status, nearby, error: locationError, locate} = useLocationStore();
	const locating = status === "locating";

	// Sections with nothing to show yet are left out; light sections then alternate white / grey
	const camps = nearby?.camps.length ? nearby.camps : data.camps;
	const sections: {key: string; dark?: boolean; show: boolean; node: React.ReactNode}[] = [
		{key: "how", show: true, node: <HowItWorksSection requestsEnabled={data.settings.requestsEnabled} />},
		{key: "ngos", show: true, node: <NgosSection leaderboard={data.leaderboard} nearby={nearby} locating={locating} locationError={locationError} onLocate={locate} />},
		{key: "camps", show: camps.length > 0, node: <CampsSection camps={camps} isNearby={!!nearby?.camps.length} />},
		{key: "presence", show: data.mapPoints.length > 0, node: <PresenceSection points={data.mapPoints} ngoCount={data.stats.ngos} />},
		{key: "heroes", show: data.heroes.donors.length > 0 || data.heroes.ngos.length > 0, node: <HeroesSection donors={data.heroes.donors} ngos={data.heroes.ngos} />},
		{key: "stories", dark: true, show: data.testimonials.length > 0, node: <TestimonialsSection testimonials={data.testimonials} />},
		{key: "verify", show: true, node: <VerifyAndSupportersSection supporters={data.supporters} />},
		{key: "faq", show: true, node: <FaqSection />},
	];
	let lightIndex = 0;
	const bands = sections
		.filter((section) => section.show)
		.map((section) => {
			if (section.dark) {
				lightIndex = 0;
				return {...section, tone: ""};
			}
			return {...section, tone: lightIndex++ % 2 === 0 ? "bg-white" : "bg-gray-50"};
		});

	return (
		<div className="bg-white text-ink">
			<HomeHeader requestsEnabled={data.settings.requestsEnabled} />
			<main>
				<HeroSection requestsEnabled={data.settings.requestsEnabled} />
				<StatsSection stats={data.stats} />
				{bands.map((band) => (
					<div key={band.key} className={band.tone}>
						{band.node}
					</div>
				))}
			</main>
			<HomeFooter supportEmail={data.settings.supportEmail} supportPhone={data.settings.supportPhone} />
			<StickyRequestButton requestsEnabled={data.settings.requestsEnabled} />
		</div>
	);
};

export default HomeView;
