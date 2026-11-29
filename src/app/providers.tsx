"use client";

import {AppProgressBar as ProgressBar} from "next-nprogress-bar";
import {Analytics} from "@vercel/analytics/next";
import {BRAND_COLORS} from "@/data/Brand";

const Providers = ({children}: {children: React.ReactNode}) => {
	return (
		<>
			{children}
			<ProgressBar height="3px" color={BRAND_COLORS.bloodRed} options={{showSpinner: false}} shallowRouting />
			<Analytics />
		</>
	);
};

export default Providers;
