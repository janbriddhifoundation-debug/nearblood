import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {ImageResponse} from "next/og";
import {BRAND_COLORS} from "@/data/Brand";

// Social share card (WhatsApp, Facebook, LinkedIn, X) for every page that doesn't set its own
export const alt = "NearBlood: find blood donors and verified NGOs near you";
export const size = {width: 1200, height: 630};
export const contentType = "image/png";

export default async function OpenGraphImage() {
	const logo = await readFile(join(process.cwd(), "public/brand/nearblood-logo-horizontal-dark-2000.png"));
	const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

	return new ImageResponse(
		(
			<div style={{width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: BRAND_COLORS.ink, color: "white"}}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={logoSrc} alt="" width={420} height={102} />
				<div style={{display: "flex", flexDirection: "column"}}>
					<div style={{fontSize: 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1}}>Find blood fast.</div>
					<div style={{fontSize: 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1, color: "#F2303F"}}>Give blood where it&apos;s needed.</div>
					<div style={{marginTop: 28, fontSize: 30, color: "#C9CDD6"}}>Verified NGOs and blood donors near you, across India.</div>
				</div>
				<div style={{display: "flex", alignItems: "center", gap: 16, fontSize: 26, color: "#C9CDD6"}}>
					<div style={{width: 14, height: 14, borderRadius: 7, background: BRAND_COLORS.bloodRed}} />
					nearblood.com
				</div>
			</div>
		),
		size,
	);
}
