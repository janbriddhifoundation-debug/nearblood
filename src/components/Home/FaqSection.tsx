"use client";

import React from "react";
import {Collapse} from "antd";
import SectionHeading from "./SectionHeading";
import {HOME_FAQS} from "@/data/Faqs";

const FaqSection = () => (
	<section id="faq" className="py-14 sm:py-20 scroll-mt-16">
		<div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
			<SectionHeading eyebrow="FAQ" title="Questions people ask us" />
			<Collapse
				accordion
				size="large"
				className="!bg-white"
				items={HOME_FAQS.map((faq, index) => ({
					key: String(index),
					// Rendered up front so the answers are in the page HTML for search engines
					forceRender: true,
					label: <span className="font-semibold text-ink">{faq.question}</span>,
					children: <p className="text-gray-600 m-0">{faq.answer}</p>,
				}))}
			/>
		</div>
	</section>
);

export default FaqSection;
