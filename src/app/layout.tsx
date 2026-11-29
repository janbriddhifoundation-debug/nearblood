import type {Metadata} from "next";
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

export const metadata: Metadata = {
	title: "NearBlood",
	description: "A platform connecting blood donors with those in need.",
	icons: {
		icon: [
			{url: "/brand/favicon.svg", type: "image/svg+xml"},
			{url: "/brand/favicon-32.png", type: "image/png", sizes: "32x32"},
		],
		shortcut: "/favicon.ico",
		apple: {url: "/brand/favicon-180.png", sizes: "180x180"},
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body className="antialiased">
				<AntdRegistry>
					<ConfigProvider
						theme={{
							token: {
								colorPrimary: BRAND_COLORS.bloodRed,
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
