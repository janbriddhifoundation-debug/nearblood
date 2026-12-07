"use client";

import React from "react";
import {ArrowRightOutlined, BankOutlined, HeartOutlined, MedicineBoxOutlined} from "@ant-design/icons";
import SectionHeading from "./SectionHeading";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

const HowItWorksSection = ({requestsEnabled}: {requestsEnabled: boolean}) => {
	const joinAs = useJoinAs();
	const joinCta = useJoinCta();
	const requester = joinCta("user");
	const donor = joinCta("donor");
	const ngo = joinCta("ngo");

	const journeys = [
		{
			icon: <MedicineBoxOutlined />,
			title: "Need Blood",
			steps: ["Raise a request with the blood group, hospital and date", "Verified NGOs near the hospital find matching donors", "Upload proof after the donation and thank the NGO"],
			cta: requester.hidden ? null : requestsEnabled ? "Request Blood" : "Opening Soon",
			onClick: () => requestsEnabled && joinAs("user"),
		},
		{
			icon: <HeartOutlined />,
			title: "Want to Donate",
			steps: ["Sign up and choose an NGO working in your area", "Get a call or WhatsApp when your blood group is needed", "Donate, then get a certificate anyone can verify"],
			cta: donor.hidden ? null : donor.label,
			onClick: () => joinAs("donor"),
		},
		{
			icon: <BankOutlined />,
			title: "Run an NGO",
			steps: ["Register your organisation and the locations you serve", "See requests near you and assign your donors", "Run camps, issue certificates and receive donations"],
			cta: ngo.hidden ? null : ngo.label,
			onClick: () => joinAs("ngo"),
		},
	];

	return (
		<section id="how-it-works" className="py-14 sm:py-20 scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading eyebrow="How It Works" title="One Platform for Patients, Donors and NGOs" description="Blood requests reach the NGOs closest to the hospital, and they call on donors who have chosen to help." />

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
					{journeys.map((journey) => (
						<div key={journey.title} className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 shadow-sm hover:shadow-lg transition-shadow flex flex-col">
							<div className="h-12 w-12 rounded-full bg-brand-soft flex items-center justify-center text-xl !text-brand mb-5">{journey.icon}</div>
							<h3 className="font-display text-xl font-semibold text-ink mb-4">{journey.title}</h3>
							<ol className="space-y-3 mb-6 flex-1">
								{journey.steps.map((step, index) => (
									<li key={step} className="flex gap-3 text-gray-600">
										<span className="flex-none h-6 w-6 rounded-full bg-gray-100 text-xs font-semibold text-ink flex items-center justify-center">{index + 1}</span>
										<span>{step}</span>
									</li>
								))}
							</ol>
							{journey.cta && (
								<button type="button" onClick={journey.onClick} className="inline-flex items-center gap-2 font-semibold text-brand hover:text-brand-dark self-start cursor-pointer">
									{journey.cta} <ArrowRightOutlined />
								</button>
							)}
						</div>
					))}
				</div>
			</div>
		</section>
	);
};

export default HowItWorksSection;
