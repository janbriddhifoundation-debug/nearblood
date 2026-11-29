"use client";

import React from "react";
import {Button, message} from "antd";
import {BankOutlined, CheckCircleFilled, HeartFilled, UserAddOutlined} from "@ant-design/icons";
import {useJoinAs} from "@/hooks/useJoinAs";

const TRUST_POINTS = ["Verified NGOs only", "Free for patients", "QR-verified donor certificates"];

const HeroSection = ({requestsEnabled}: {requestsEnabled: boolean}) => {
	const joinAs = useJoinAs();

	return (
		<section
			className="relative flex items-center min-h-[78vh] bg-cover bg-center px-4 py-20 sm:py-28"
			style={{backgroundImage: 'linear-gradient(105deg, rgba(20, 23, 31, 0.92) 0%, rgba(20, 23, 31, 0.75) 45%, rgba(20, 23, 31, 0.35) 100%), url("/bg.png")'}}>
			<div className="max-w-7xl mx-auto w-full sm:px-2 lg:px-4">
				<div className="max-w-2xl text-white">
					<div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-sm mb-6">
						<HeartFilled className="!text-brand" /> Blood, from people near you
					</div>
					<h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
						Find blood fast. <span className="text-[#F2303F]">Give blood</span> where it&apos;s needed.
					</h1>
					<p className="mt-6 text-lg sm:text-xl text-gray-200 max-w-xl">NearBlood connects patients with verified NGOs and blood donors in their own area, and keeps every donation traceable.</p>

					<div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
						<Button
							type="primary"
							size="large"
							icon={<HeartFilled />}
							className="!h-12 !px-6 !font-semibold"
							onClick={() => (requestsEnabled ? joinAs("user") : message.info("Blood requests open soon. NGOs and donors can join now."))}>
							Request Blood
						</Button>
						<Button size="large" icon={<UserAddOutlined />} className="!h-12 !px-6 !font-semibold !bg-white !border-white !text-brand hover:!bg-gray-100" onClick={() => joinAs("donor")}>
							Register as a Donor
						</Button>
						<Button size="large" icon={<BankOutlined />} className="!h-12 !px-6 !font-semibold !bg-white/10 !border-white/40 !text-white hover:!bg-white/20" onClick={() => joinAs("ngo")}>
							Register NGO
						</Button>
					</div>
					{!requestsEnabled && <p className="mt-3 text-sm text-gray-300">Blood requests open soon. We&apos;re onboarding NGOs and donors first.</p>}

					<ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-200">
						{TRUST_POINTS.map((point) => (
							<li key={point} className="flex items-center gap-2">
								<CheckCircleFilled className="!text-green-400" /> {point}
							</li>
						))}
					</ul>
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
