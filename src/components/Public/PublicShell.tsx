import React from "react";
import HomeHeader from "@/components/Home/HomeHeader";
import HomeFooter from "@/components/Home/HomeFooter";
import StickyRequestButton from "@/components/Public/StickyRequestButton";
import {getPublicSettings} from "@/services/settingsService";

// Header + footer for every public page (home, about, legal, NGO directory, join pages)
const PublicShell = async ({children}: {children: React.ReactNode}) => {
	let support = {supportEmail: "", supportPhone: ""};
	let requestsEnabled = false;
	try {
		const settings = await getPublicSettings();
		support = {supportEmail: settings.supportEmail, supportPhone: settings.supportPhone};
		requestsEnabled = settings.requestsEnabled;
	} catch {
		// Footer just hides the contact lines if settings can't be loaded
	}

	return (
		<div className="min-h-screen flex flex-col bg-white text-ink">
			<HomeHeader requestsEnabled={requestsEnabled} />
			<main className="flex-1">{children}</main>
			<HomeFooter supportEmail={support.supportEmail} supportPhone={support.supportPhone} />
			<StickyRequestButton requestsEnabled={requestsEnabled} />
		</div>
	);
};

export default PublicShell;
