import React from "react";

interface SectionHeadingProps {
	eyebrow?: string;
	title: string;
	description?: React.ReactNode;
	align?: "center" | "left";
	dark?: boolean;
}

// Shared heading for home page sections
const SectionHeading: React.FC<SectionHeadingProps> = ({eyebrow, title, description, align = "center", dark = false}) => (
	<div className={`max-w-3xl mb-10 sm:mb-12 ${align === "center" ? "mx-auto text-center" : ""}`}>
		{eyebrow && <div className={`text-sm font-semibold uppercase tracking-wider mb-2 ${dark ? "text-red-300" : "text-brand"}`}>{eyebrow}</div>}
		<h2 className={`font-display text-3xl md:text-4xl font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>{title}</h2>
		{description && <p className={`mt-4 text-lg ${dark ? "text-gray-300" : "text-gray-600"}`}>{description}</p>}
	</div>
);

export default SectionHeading;
