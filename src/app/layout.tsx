import type {Metadata, Viewport} from "next";
import {Inter, Poppins} from "next/font/google";
import {AntdRegistry} from "@ant-design/nextjs-registry";
import {App, ConfigProvider} from "antd";
import "@ant-design/v5-patch-for-react-19";
import "antd/dist/reset.css";
import "./globals.css";
import {SessionProvider} from "next-auth/react";

// new import for map
import "leaflet/dist/leaflet.css";
import Providers from "./providers";
import {BRAND_COLORS} from "@/data/Brand";

// Brand kit typography: Poppins for headings (font-display), Inter for body text and dashboards
const poppins = Poppins({subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap"});
const inter = Inter({subsets: ["latin"], variable: "--font-inter", display: "swap"});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://nearblood.com";

export const metadata: Metadata = {
	metadataBase: new URL(siteUrl),
	title: {default: "NearBlood | Find blood donors and verified NGOs near you", template: "%s | NearBlood"},
	description: "NearBlood connects patients with verified NGOs and blood donors in their area. Request blood, register as a donor, join blood donation camps and verify donation certificates.",
	applicationName: "NearBlood",
	icons: {
		icon: [
			{url: "/brand/favicon.svg", type: "image/svg+xml"},
			{url: "/brand/favicon-32.png", type: "image/png", sizes: "32x32"},
		],
		shortcut: "/favicon.ico",
		apple: {url: "/brand/favicon-180.png", sizes: "180x180"},
	},
	openGraph: {siteName: "NearBlood", type: "website", locale: "en_IN", images: [{url: "/brand/nearblood-logo-horizontal-light-2000.png", width: 2000, height: 487, alt: "NearBlood"}]},
};

export const viewport: Viewport = {themeColor: BRAND_COLORS.bloodRed};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en-IN" className={`${poppins.variable} ${inter.variable}`}>
			<body className="antialiased font-sans text-ink bg-white">
				<AntdRegistry>
					<ConfigProvider
						theme={{
							token: {
								colorPrimary: BRAND_COLORS.bloodRed,
								colorLink: BRAND_COLORS.bloodRed,
								colorTextBase: BRAND_COLORS.ink,
								fontFamily: "var(--font-inter), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
								borderRadius: 8,
								borderRadiusLG: 12,
								controlHeight: 36,
							},
							components: {
								Card: {headerFontSize: 16},
								Table: {headerBg: "#f8f9fb", headerColor: "#4b5563"},
								Menu: {itemBorderRadius: 8, itemSelectedBg: "#fdecee", itemSelectedColor: BRAND_COLORS.bloodRed},
								Layout: {headerBg: "#ffffff", siderBg: "#ffffff", bodyBg: "#f6f7f9"},
							},
						}}>
						<SessionProvider>
							<Providers>
								<App>{children}</App>
							</Providers>
						</SessionProvider>
					</ConfigProvider>
				</AntdRegistry>
			</body>
		</html>
	);
}
