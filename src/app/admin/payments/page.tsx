"use client";

import React, {useEffect, useState} from "react";
import {Tabs} from "antd";
import BankVerificationPanel from "@/components/Admin/Payments/BankVerificationPanel";
import DonationsPanel from "@/components/Admin/Payments/DonationsPanel";
import PayoutsPanel from "@/components/Admin/Payments/PayoutsPanel";
import PageHeader from "@/components/PageHeader";

const TABS = ["donations", "payouts", "bank"] as const;

const Page = () => {
	const [activeTab, setActiveTab] = useState<string>("donations");

	useEffect(() => {
		const tab = new URLSearchParams(window.location.search).get("tab");
		if (tab && (TABS as readonly string[]).includes(tab)) setActiveTab(tab);
	}, []);

	return (
		<div className="dashboard-page">
			<PageHeader title="Payments & payouts" description={<>Donations to NGOs, platform fees, payouts and NGO bank verification.</>} />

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
