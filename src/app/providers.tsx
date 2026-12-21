"use client";

import {AppProgressBar as ProgressBar} from "next-nprogress-bar";
import {BRAND_COLORS} from "@/data/Brand";
import SignInModal from "@/components/SignInModal";
import InAppBrowserModal from "@/components/InAppBrowserModal";
import MetaPixel from "@/components/MetaPixel";

const Providers = ({children}: {children: React.ReactNode}) => {
	return (
		<>
			{children}
			<SignInModal />
			<InAppBrowserModal />
			<MetaPixel />
			<ProgressBar height="3px" color={BRAND_COLORS.bloodRed} options={{showSpinner: false}} shallowRouting />
		</>
	);
};

export default Providers;
