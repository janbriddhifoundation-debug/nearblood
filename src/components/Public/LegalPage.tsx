import React from "react";
import PageHero from "@/components/Public/PageHero";

export type TLegalSection = {id: string; title: string; content: React.ReactNode};

// Long-form legal page: title band, sticky contents on desktop, readable text column
const LegalPage = ({title, intro, updated, sections}: {title: string; intro: string; updated: string; sections: TLegalSection[]}) => (
	<>
		<PageHero eyebrow="Legal" title={title} description={intro} />
		<section className="py-12 sm:py-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-4 gap-10">
				<nav className="hidden lg:block" aria-label="On this page">
					<div className="sticky top-24">
						<div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">On this page</div>
						<ol className="space-y-2 text-sm">
							{sections.map((section, index) => (
								<li key={section.id}>
									<a href={`#${section.id}`} className="!text-gray-600 hover:!text-brand">
										{index + 1}. {section.title}
									</a>
								</li>
							))}
						</ol>
					</div>
				</nav>
				<article className="lg:col-span-3 max-w-3xl prose-nb">
					<p className="text-sm text-gray-500">Last updated: {updated}</p>
					{sections.map((section, index) => (
						<section key={section.id} id={section.id} className="scroll-mt-24">
							<h2>
								{index + 1}. {section.title}
							</h2>
							{section.content}
						</section>
					))}
				</article>
			</div>
		</section>
	</>
);

export default LegalPage;
