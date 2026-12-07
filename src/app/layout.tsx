import type {Metadata, Viewport} from "next";
import {SITE_DESCRIPTION, SITE_NAME, SITE_URL} from "@/data/Seo";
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


export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: {default: "Find Blood Donors Near You | Request Blood Free | NearBlood", template: "%s | NearBlood"},
	description: SITE_DESCRIPTION,
	applicationName: "NearBlood",
	icons: {
		// Square app icon (white drop on red) from the brand kit; favicon.ico in app/ has 16-64 px
		icon: [
			{url: "/brand/favicon-app.svg", type: "image/svg+xml"},
			{url: "/brand/favicon-app-32.png", type: "image/png", sizes: "32x32"},
		],
		shortcut: "/favicon.ico",
		apple: {url: "/brand/apple-touch-icon.png", sizes: "180x180"},
	},
	openGraph: {siteName: SITE_NAME, type: "website", locale: "en_IN"},
	twitter: {card: "summary_large_image"},
	formatDetection: {telephone: false},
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
