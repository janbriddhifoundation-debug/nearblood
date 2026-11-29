"use client";

import React, {useEffect, useState} from "react";
import {Tabs} from "antd";
import NgoBankDetails from "@/components/Ngo/NgoBankDetails";
import NgoDonationsPanel from "@/components/Ngo/NgoDonationsPanel";

const TABS = ["donations", "payouts", "bank"] as const;

const Page = () => {
	const [activeTab, setActiveTab] = useState<string>("donations");

	// Links from notifications open a tab with ?tab=
	useEffect(() => {
		const tab = new URLSearchParams(window.location.search).get("tab");
		if (tab && (TABS as readonly string[]).includes(tab)) setActiveTab(tab);
	}, []);

	return (
		<div style={{padding: 32, maxWidth: 1320, margin: "0 auto"}}>
			<div className="text-2xl font-semibold mb-5">Donations & payouts</div>
			<div className="text-sm leading-[22px] text-gray-600 mb-6">People whose blood requests you fulfil can thank you with a donation. Set up your bank account to receive them.</div>

			<Tabs activeKey={activeTab} onChange={setActiveTab} destroyOnHidden
				items={[
					{key: "donations", label: "Donations", children: <NgoDonationsPanel view="donations" />},
					{key: "payouts", label: "Payouts", children: <NgoDonationsPanel view="payouts" />},
					{key: "bank", label: "Bank & terms", children: <NgoBankDetails />},
				]} />
		</div>
	);
};

export default Page;
