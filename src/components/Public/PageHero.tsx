import React from "react";

interface PageHeroProps {
	eyebrow?: string;
	title: string;
	description?: React.ReactNode;
	children?: React.ReactNode;
}

// Title band at the top of inner public pages
const PageHero: React.FC<PageHeroProps> = ({eyebrow, title, description, children}) => (
	<section className="relative overflow-hidden bg-ink">
		<div className="absolute inset-0 opacity-30" style={{background: "radial-gradient(circle at 85% 20%, #E11D2E 0, transparent 45%)"}} aria-hidden />
		<div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
			{eyebrow && <div className="text-sm font-semibold uppercase tracking-wider text-red-300 mb-3">{eyebrow}</div>}
			<h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-3xl">{title}</h1>
			{description && <p className="mt-4 text-lg text-gray-300 max-w-2xl">{description}</p>}
			{children && <div className="mt-8">{children}</div>}
		</div>
	</section>
);

export default PageHero;
