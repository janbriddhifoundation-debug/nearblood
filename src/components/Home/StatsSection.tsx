"use client";

import React from "react";
import CountUp from "react-countup";
import {BankOutlined, CheckCircleOutlined, HeartOutlined, SafetyCertificateOutlined} from "@ant-design/icons";

type TStats = {ngos: number; donors: number; requestsFulfilled: number; certificates: number; areas: number};

// Animated counters; they start when scrolled into view
const StatsSection = ({stats}: {stats: TStats}) => {
	const items = [
		{label: "Verified NGOs", value: stats.ngos, icon: <BankOutlined />},
		{label: "Registered donors", value: stats.donors, icon: <HeartOutlined />},
		{label: "Requests fulfilled", value: stats.requestsFulfilled, icon: <CheckCircleOutlined />},
		{label: "Certificates issued", value: stats.certificates, icon: <SafetyCertificateOutlined />},
	].filter((item) => item.value > 0);

	// A row of zeros looks broken on a young platform: show only numbers we actually have
	if (items.length === 0) return null;

	return (
		<section className="bg-night border-t border-white/5 py-12 sm:py-14" aria-label="NearBlood in numbers">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex flex-wrap justify-center gap-y-8">
					{items.map((item) => (
						<div key={item.label} className="text-center w-1/2 lg:w-1/4 px-3">
							<div className="mx-auto mb-3 h-11 w-11 rounded-full bg-white/10 flex items-center justify-center text-lg !text-[#F2303F]">{item.icon}</div>
							<div className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
								<CountUp end={item.value} duration={2} separator="," enableScrollSpy scrollSpyOnce />
							</div>
							<div className="mt-1 text-sm sm:text-base text-gray-300">{item.label}</div>
						</div>
					))}
				</div>
				{stats.areas > 0 && (
					<p className="text-center text-sm text-gray-400 mt-8">
						Working across {stats.areas} area{stats.areas === 1 ? "" : "s"}, and growing
					</p>
				)}
			</div>
		</section>
	);
};

export default StatsSection;
