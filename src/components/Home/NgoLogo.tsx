import React from "react";

// NGO logo, or its initials on a soft red tile when it hasn't uploaded one
const NgoLogo = ({name, logoUrl, size = 48}: {name: string | null; logoUrl: string | null; size?: number}) => {
	const initials =
		(name ?? "NGO")
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((word) => word.charAt(0).toUpperCase())
			.join("") || "N";

	return (
		<div className="flex-none rounded-xl border border-gray-100 bg-white flex items-center justify-center overflow-hidden" style={{width: size, height: size}}>
			{logoUrl ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img src={logoUrl} alt={`${name ?? "NGO"} logo`} className="max-h-full max-w-full object-contain p-1" />
			) : (
				<span className="h-full w-full bg-brand-soft text-brand font-semibold flex items-center justify-center" style={{fontSize: size * 0.34}} aria-hidden>
					{initials}
				</span>
			)}
		</div>
	);
};

export default NgoLogo;
