"use client";

import React, {useEffect, useState} from "react";
import {Tabs} from "antd";
import NgoBankDetails from "@/components/Ngo/NgoBankDetails";
import NgoDonationsPanel from "@/components/Ngo/NgoDonationsPanel";
import PageHeader from "@/components/PageHeader";

const TABS = ["donations", "payouts", "bank"] as const;

const Page = () => {
	const [activeTab, setActiveTab] = useState<string>("donations");

	// Links from notifications open a tab with ?tab=
	useEffect(() => {
		const tab = new URLSearchParams(window.location.search).get("tab");
		if (tab && (TABS as readonly string[]).includes(tab)) setActiveTab(tab);
	}, []);

	return (
		<div className="dashboard-page">
			<PageHeader title="Donations & Payouts" description={<>People whose blood requests you fulfil can thank you with a donation. Set up your bank account to receive them.</>} />

			<Tabs activeKey={activeTab} onChange={setActiveTab} destroyOnHidden
				items={[
					{key: "donations", label: "Donations", children: <NgoDonationsPanel view="donations" />},
					{key: "payouts", label: "Payouts", children: <NgoDonationsPanel view="payouts" />},
					{key: "bank", label: "Bank & Terms", children: <NgoBankDetails />},
				]} />
		</div>
	);
};

export default Page;
