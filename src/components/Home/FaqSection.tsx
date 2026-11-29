"use client";

import React from "react";
import {Collapse} from "antd";
import SectionHeading from "./SectionHeading";

// General guidance only; donors are always screened by the blood bank on the day
const FAQS = [
	{
		question: "Who can donate blood?",
		answer: "Generally, healthy people aged 18–65 who weigh at least 45 kg and have normal haemoglobin can donate. The blood bank does a short health check before every donation, so the final decision is always theirs.",
	},
	{
		question: "How often can I donate?",
		answer: "In India, men can donate whole blood every 3 months (90 days) and women every 4 months (120 days). Your donor dashboard shows the next date you're eligible.",
	},
	{
		question: "Does a patient pay anything to use NearBlood?",
		answer: "No. Raising a request and getting matched with donors is free. After a request is fulfilled, the family can choose to thank the NGO with a donation of any amount. It is never required.",
	},
	{
		question: "How do you check the NGOs?",
		answer: "Every NGO submits its registration certificate, a contact person's government ID and the areas it covers. Our team reviews them before the NGO can see requests or manage donors.",
	},
	{
		question: "What happens to my personal information?",
		answer: "Your contact details are shared only with the NGO handling your request or the NGO you donate through. The public site shows donors as first name and initial only, and you can switch that off in your profile.",
	},
	{
		question: "How do I know a donation certificate is real?",
		answer: "Scan the QR code on the certificate or enter its number in “Verify a donation certificate” above. You'll see who it was issued to and by which NGO, or a warning if it's invalid or revoked.",
	},
];

const FaqSection = () => (
	<section id="faq" className="py-16 sm:py-24 bg-gray-50 scroll-mt-16">
		<div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
			<SectionHeading eyebrow="FAQ" title="Questions people ask us" />
			<Collapse
				accordion
				size="large"
				className="!bg-white"
				items={FAQS.map((faq, index) => ({
					key: String(index),
					label: <span className="font-semibold text-ink">{faq.question}</span>,
					children: <p className="text-gray-600 m-0">{faq.answer}</p>,
				}))}
			/>
		</div>
	</section>
);

export default FaqSection;
