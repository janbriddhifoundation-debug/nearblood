"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {Alert, Card, Spin, message} from "antd";
import {CalendarOutlined, CheckCircleOutlined, HeartOutlined, TeamOutlined} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import ChartCard, {CHART_AXIS_PROPS, CHART_COLORS} from "@/components/ChartCard";
import CompanyInviteCard from "@/components/Company/CompanyInviteCard";
import {BLOOD_GROUPS} from "@/data/Others";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TOverview = {
	company: {name: string; inviteCode: string; requireWorkEmail: boolean};
	stats: {enrolled: number; registeredDonors: number; approvedDonors: number; availableNow: number; unitsAllTime: number; unitsThisYear: number; campDonations: number; requestDonations: number};
	bloodGroups: Record<string, number>;
	monthly: {month: string; units: number}[];
	byOffice: {name: string; units: number}[];
	byDepartment: {name: string; units: number}[];
};

const RankList = ({title, rows}: {title: string; rows: {name: string; units: number}[]}) => (
	<Card className="!rounded-xl h-full" title={title}>
		{rows.length === 0 ? (
			<p className="text-sm text-gray-500 m-0">No data yet</p>
		) : (
			<ol className="m-0 p-0 list-none space-y-2">
				{rows.map((row, index) => (
					<li key={row.name} className="flex items-center justify-between gap-3 text-sm">
						<span className="truncate">
							<span className="text-gray-400 mr-2">{index + 1}.</span>
							{row.name}
						</span>
						<span className="font-semibold text-ink shrink-0">{row.units} units</span>
					</li>
				))}
			</ol>
		)}
	</Card>
);

const Page = () => {
	const [data, setData] = useState<TOverview | null>(null);
	const [loading, setLoading] = useState(true);

	const fetchOverview = useCallback(async () => {
		try {
			setLoading(true);
			const {data: response} = await axios.get("/api/v1/company/overview");
			setData(response);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchOverview();
	}, [fetchOverview]);

	if (loading || !data) return <Spin className="!block !mx-auto !mt-16" />;

	const {stats} = data;
	const bloodGroupRows = BLOOD_GROUPS.map((group) => ({group, donors: data.bloodGroups[group] ?? 0}));
	const notYetDonors = stats.enrolled - stats.registeredDonors;

	return (
		<div className="dashboard-page">
			<PageHeader title={`${data.company.name} Blood Donor Programme`} description="Totals for employees who joined through your invite link. Names are shown only for employees who chose to share them." />

			<CompanyInviteCard companyName={data.company.name} inviteCode={data.company.inviteCode} requireWorkEmail={data.company.requireWorkEmail} />

			{notYetDonors > 0 && <Alert type="info" showIcon className="!mb-6" message={`${notYetDonors} employee${notYetDonors === 1 ? " has" : "s have"} joined but not finished their donor profile yet.`} description="A gentle reminder in your next staff update helps. They finish it from their NearBlood account." />}

			<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
				<StatCard icon={<TeamOutlined />} title="Employees Joined" value={stats.enrolled} hint={`${stats.registeredDonors} with a donor profile`} href="/company/employees" />
				<StatCard icon={<CheckCircleOutlined />} title="Approved Donors" value={stats.approvedDonors} hint={`${stats.availableNow} available right now`} />
				<StatCard icon={<HeartOutlined />} title="Units Donated" value={stats.unitsAllTime} hint={`${stats.unitsThisYear} this year`} />
				<StatCard icon={<CalendarOutlined />} title="Camp Donations" value={stats.campDonations} hint={`${stats.requestDonations} for patients' requests`} href="/company/camps" />
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
				<ChartCard
					title="Units Donated per Month"
					subtitle="Last 12 months"
					data={data.monthly}
					rowKey="month"
					columns={[
						{title: "Month", dataIndex: "month"},
						{title: "Units", dataIndex: "units", align: "right"},
					]}>
					<ResponsiveContainer width="100%" height="100%">
						<BarChart data={data.monthly} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
							<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
							<XAxis dataKey="month" {...CHART_AXIS_PROPS} />
							<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
							<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
							<Bar dataKey="units" name="Units" fill={CHART_COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={24} />
						</BarChart>
					</ResponsiveContainer>
				</ChartCard>

				<ChartCard
					title="Approved Donors by Blood Group"
					subtitle="Who your workforce can help"
					data={bloodGroupRows}
					rowKey="group"
					columns={[
						{title: "Blood Group", dataIndex: "group"},
						{title: "Donors", dataIndex: "donors", align: "right"},
					]}>
					<ResponsiveContainer width="100%" height="100%">
						<BarChart data={bloodGroupRows} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
							<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
							<XAxis dataKey="group" {...CHART_AXIS_PROPS} />
							<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
							<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
							<Bar dataKey="donors" name="Donors" fill={CHART_COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={24} />
						</BarChart>
					</ResponsiveContainer>
				</ChartCard>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<RankList title="Top Offices" rows={data.byOffice} />
				<RankList title="Top Departments" rows={data.byDepartment} />
			</div>
		</div>
	);
};

export default Page;
