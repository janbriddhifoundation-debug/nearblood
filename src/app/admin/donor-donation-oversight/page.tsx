"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import {Card, Spin, Tabs, Tag, message} from "antd";
import {CheckCircleOutlined, ClockCircleOutlined, HeartOutlined, SafetyCertificateOutlined, TeamOutlined} from "@ant-design/icons";
import AdminDonorsPanel from "@/components/Admin/AdminDonorsPanel";
import AdminDonationsPanel from "@/components/Admin/AdminDonationsPanel";
import {BLOOD_GROUPS} from "@/data/Others";
import StatCard from "@/components/StatCard";
import {getErrorMessage} from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";

type TSummary = {
	totalDonors: number;
	status: Record<string, number>;
	source: Record<string, number>;
	bloodGroups: Record<string, number>;
	availableDonors: number;
	donorsWithAccount: number;
	totalDonations: number;
	pendingCertificates: number;
};


const Page = () => {
	const [loading, setLoading] = useState(true);
	const [summary, setSummary] = useState<TSummary | null>(null);
	const [organisations, setOrganisations] = useState<{id: string; name: string | null}[]>([]);

	const fetchSummary = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/donors/summary");
			setSummary(data?.summary ?? null);
			setOrganisations(data?.organisations ?? []);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchSummary();
	}, [fetchSummary]);

	return (
		<div className="dashboard-page">
			<PageHeader title="Donors & Donations" description={<>All donors across NGOs, how they joined, and every donation from assignment to certificate.</>} />

			<Spin spinning={loading}>
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 mb-6">
					<StatCard icon={<TeamOutlined />} title="Total Donors" value={summary?.totalDonors ?? 0} hint={`${summary?.source?.SELF ?? 0} self sign-ups · ${summary?.donorsWithAccount ?? 0} with login`} />
					<StatCard icon={<ClockCircleOutlined />} title="Waiting for NGO Approval" value={summary?.status?.PENDING ?? 0} />
					<StatCard icon={<CheckCircleOutlined />} title="Available Now" value={summary?.availableDonors ?? 0} hint="Approved and not paused" />
					<StatCard icon={<HeartOutlined />} title="Donations Certified" value={summary?.totalDonations ?? 0} />
					<StatCard icon={<SafetyCertificateOutlined />} title="Certificates Not Issued" value={summary?.pendingCertificates ?? 0} hint="Closed requests without a certificate" />
				</div>

				<Card size="small" className="!mb-8">
					<div className="flex flex-wrap items-center gap-2">
						<span className="text-sm text-gray-600 mr-2">Approved donors by blood group:</span>
						{BLOOD_GROUPS.map((group) => (
							<Tag key={group} color={summary?.bloodGroups?.[group] ? "red" : "default"}>
								{group}: {summary?.bloodGroups?.[group] ?? 0}
							</Tag>
						))}
					</div>
				</Card>
			</Spin>

			<Tabs
				items={[
					{key: "donors", label: "Donors", children: <AdminDonorsPanel organisations={organisations} />},
					{key: "donations", label: "Donations", children: <AdminDonationsPanel organisations={organisations} />},
				]}
			/>
		</div>
	);
};

export default Page;
