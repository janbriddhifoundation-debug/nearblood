"use client";

import React, {useEffect, useState} from "react";
import {Tabs} from "antd";
import BankVerificationPanel from "@/components/Admin/Payments/BankVerificationPanel";
import DonationsPanel from "@/components/Admin/Payments/DonationsPanel";
import PayoutsPanel from "@/components/Admin/Payments/PayoutsPanel";

const TABS = ["donations", "payouts", "bank"] as const;

const Page = () => {
	const [activeTab, setActiveTab] = useState<string>("donations");

	useEffect(() => {
		const tab = new URLSearchParams(window.location.search).get("tab");
		if (tab && (TABS as readonly string[]).includes(tab)) setActiveTab(tab);
	}, []);

	return (
		<div style={{padding: 32, maxWidth: 1320, margin: "0 auto"}}>
			<div className="text-2xl font-semibold mb-5">Payments & payouts</div>
			<div className="text-sm leading-[22px] text-gray-600 mb-6">Donations to NGOs, platform fees, payouts and NGO bank verification.</div>

			<Tabs activeKey={activeTab} onChange={setActiveTab} destroyOnHidden
				items={[
					{key: "donations", label: "Donations", children: <DonationsPanel />},
					{key: "payouts", label: "Payouts to NGOs", children: <PayoutsPanel />},
					{key: "bank", label: "Bank verification", children: <BankVerificationPanel />},
				]} />
		</div>
	);
};

export default Page;
