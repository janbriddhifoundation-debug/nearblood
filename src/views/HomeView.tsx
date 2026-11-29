"use client";

import React, {useState} from "react";
import axios from "axios";
import HomeHeader from "@/components/Home/HomeHeader";
import HeroSection from "@/components/Home/HeroSection";
import StatsSection from "@/components/Home/StatsSection";
import HowItWorksSection from "@/components/Home/HowItWorksSection";
import NgosSection, {TNearbyNgo} from "@/components/Home/NgosSection";
import CampsSection, {THomeCamp} from "@/components/Home/CampsSection";
import PresenceSection from "@/components/Home/PresenceSection";
import HeroesSection from "@/components/Home/HeroesSection";
import TestimonialsSection from "@/components/Home/TestimonialsSection";
import VerifyAndSupportersSection from "@/components/Home/VerifyAndSupportersSection";
import FaqSection from "@/components/Home/FaqSection";
import HomeFooter from "@/components/Home/HomeFooter";
import {getErrorMessage} from "@/utils/getErrorMessage";
import type {THomeData} from "@/services/homeService";

// Public home page. Server-loaded data (cached) + an optional "near you" search using the browser's location.
const HomeView = ({data}: {data: THomeData}) => {
	const [locating, setLocating] = useState(false);
	const [locationError, setLocationError] = useState<string | null>(null);
	const [nearby, setNearby] = useState<{ngos: TNearbyNgo[]; camps: THomeCamp[]; radiusKm: number} | null>(null);

	const locate = () => {
		if (!navigator.geolocation) {
			setLocationError("Your browser can't share location. Try another browser or device.");
			return;
		}

		setLocating(true);
		setLocationError(null);
		navigator.geolocation.getCurrentPosition(
			async (position) => {
				try {
					const {data: result} = await axios.get("/api/v1/public/nearby", {params: {lat: position.coords.latitude, lon: position.coords.longitude}});
					setNearby({ngos: result.ngos ?? [], camps: result.camps ?? [], radiusKm: result.radiusKm});
				} catch (error) {
					setLocationError(getErrorMessage(error));
				} finally {
					setLocating(false);
				}
			},
			() => {
				setLocating(false);
				setLocationError("We couldn't get your location. Allow location access in your browser and try again.");
			},
			{enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000},
		);
	};

	return (
		<div className="font-display bg-white text-ink">
			<HomeHeader />
			<main>
				<HeroSection requestsEnabled={data.settings.requestsEnabled} />
				<StatsSection stats={data.stats} />
				<HowItWorksSection requestsEnabled={data.settings.requestsEnabled} />
				<NgosSection leaderboard={data.leaderboard} nearby={nearby} locating={locating} locationError={locationError} onLocate={locate} />
				<CampsSection camps={nearby?.camps.length ? nearby.camps : data.camps} isNearby={!!nearby?.camps.length} />
				<PresenceSection points={data.mapPoints} ngoCount={data.stats.ngos} />
				<HeroesSection donors={data.heroes.donors} ngos={data.heroes.ngos} />
				<TestimonialsSection testimonials={data.testimonials} />
				<VerifyAndSupportersSection supporters={data.supporters} />
				<FaqSection />
			</main>
			<HomeFooter supportEmail={data.settings.supportEmail} supportPhone={data.settings.supportPhone} />
		</div>
	);
};

export default HomeView;
