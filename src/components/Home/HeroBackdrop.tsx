import React from "react";

// Brand illustration behind the home hero: ink-to-red gradient, a soft dot grid and a network of
// connected points (patients, NGOs and donors finding each other). Pure SVG, no image download.
const NODES: [number, number, number][] = [
	// x, y, size (3 = highlighted red node)
	[820, 180, 2], [960, 120, 1], [1100, 210, 3], [1240, 150, 1], [1350, 260, 2],
	[880, 330, 1], [1020, 300, 2], [1180, 360, 1], [1310, 420, 3], [930, 470, 2],
	[1070, 450, 1], [1220, 520, 2], [1380, 580, 1], [990, 600, 3], [1140, 640, 1], [860, 620, 1],
];
const LINKS: [number, number][] = [
	[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 2], [6, 7], [7, 4], [7, 8],
	[5, 9], [9, 10], [10, 6], [10, 11], [11, 8], [11, 12], [9, 13], [13, 14], [14, 11], [13, 15],
];

const HeroBackdrop = () => (
	<div className="absolute inset-0 overflow-hidden" aria-hidden>
		<div className="absolute inset-0" style={{background: "linear-gradient(125deg, #14171F 0%, #1B1F2A 48%, #2B1118 100%)"}} />
		<div className="absolute -top-40 right-[-10%] h-[620px] w-[620px] rounded-full opacity-40 blur-3xl" style={{background: "radial-gradient(circle, #E11D2E 0%, transparent 65%)"}} />
		<div className="absolute -bottom-48 -left-32 h-[480px] w-[480px] rounded-full opacity-20 blur-3xl" style={{background: "radial-gradient(circle, #F2303F 0%, transparent 65%)"}} />

		<svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
			<defs>
				<pattern id="hero-dots" width="28" height="28" patternUnits="userSpaceOnUse">
					<circle cx="2" cy="2" r="1.2" fill="#ffffff" opacity="0.12" />
				</pattern>
				<radialGradient id="hero-fade" cx="70%" cy="40%" r="70%">
					<stop offset="0%" stopColor="#fff" stopOpacity="1" />
					<stop offset="100%" stopColor="#fff" stopOpacity="0" />
				</radialGradient>
				<mask id="hero-mask">
					<rect width="1440" height="800" fill="url(#hero-fade)" />
				</mask>
			</defs>

			<rect width="1440" height="800" fill="url(#hero-dots)" mask="url(#hero-mask)" />

			{/* Large faint blood drop */}
			<path d="M1180 40 C1180 40 1000 250 1000 380 a180 180 0 0 0 360 0 C1360 250 1180 40 1180 40Z" fill="none" stroke="#F2303F" strokeOpacity="0.12" strokeWidth="2" />

			<g mask="url(#hero-mask)">
				{LINKS.map(([from, to]) => (
					<line key={`${from}-${to}`} x1={NODES[from][0]} y1={NODES[from][1]} x2={NODES[to][0]} y2={NODES[to][1]} stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
				))}
				{NODES.map(([x, y, size], index) =>
					size === 3 ? (
						<g key={index}>
							<circle cx={x} cy={y} r="16" fill="#E11D2E" opacity="0.18" className="motion-safe:animate-ping" style={{transformOrigin: `${x}px ${y}px`, animationDuration: `${3 + index % 3}s`}} />
							<circle cx={x} cy={y} r="6" fill="#F2303F" />
						</g>
					) : (
						<circle key={index} cx={x} cy={y} r={size === 2 ? 4 : 2.5} fill="#ffffff" opacity={size === 2 ? 0.5 : 0.3} />
					),
				)}
			</g>
		</svg>

		{/* Keep the text side calm and readable */}
		<div className="absolute inset-0" style={{background: "linear-gradient(90deg, rgba(20,23,31,0.85) 0%, rgba(20,23,31,0.35) 45%, rgba(20,23,31,0) 70%)"}} />
	</div>
);

export default HeroBackdrop;
