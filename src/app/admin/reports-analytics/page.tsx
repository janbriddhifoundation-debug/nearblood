"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import type {Dayjs} from "dayjs";
import {Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {Button, Card, DatePicker, Spin, message} from "antd";
import {BankOutlined, CalendarOutlined, CheckCircleOutlined, DownloadOutlined, FileTextOutlined, HeartOutlined, TeamOutlined} from "@ant-design/icons";
import StatCard from "@/components/StatCard";
import ChartCard, {CHART_AXIS_PROPS, CHART_COLORS} from "@/components/ChartCard";
import {REQUEST_BLOOD_GROUPS} from "@/data/Others";
import {getErrorMessage} from "@/utils/getErrorMessage";
import ResponsiveTable from "@/components/ResponsiveTable";
import RequestReport from "@/components/Admin/Requests/RequestReport";

const {RangePicker} = DatePicker;

type TMonthly = {month: string; requests: number; donations: number; selfSignups: number; ngoAdded: number};

type TReport = {
	range: {from: string; to: string};
	totals: {requests: number; requestsClosed: number; donations: number; newDonors: number; newNgos: number; camps: number; campUnits: number; campDonors: number};
	monthly: TMonthly[];
	requestsByBloodGroup: {bloodGroup: string; count: number}[];
	outcomes: Record<string, number>;
	topNgos: {id: string; name: string | null; donations: number; requestsServed: number; activeDonors: number}[];
};

const STAGES = [
	{key: "REQUEST_SENT", label: "Waiting for Donors"},
	{key: "DONORS_ASSIGNED", label: "Donors Assigned"},
	{key: "DONATION_PROOF_SUBMITTED", label: "Proof Submitted"},
	{key: "REQUEST_CLOSED", label: "Fulfilled"},
	{key: "REQUEST_EXPIRED", label: "Expired, No Donor"},
	{key: "REQUEST_CANCELLED", label: "Closed by Requester"},
];

const monthLabel = (month: string) => dayjs(`${month}-01`).format("MMM YY");

function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
	if (!rows.length) return;
	const headers = Object.keys(rows[0]);
	const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
	const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => escape(row[header])).join(","))].join("\n");
	const url = URL.createObjectURL(new Blob([csv], {type: "text/csv"}));
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}

const Page = () => {
	const [loading, setLoading] = useState(true);
	const [report, setReport] = useState<TReport | null>(null);
	const [range, setRange] = useState<{from?: string; to?: string}>({});

	const fetchReport = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/reports", {params: range});
			setReport(data);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [range]);

	useEffect(() => {
		void fetchReport();
	}, [fetchReport]);

	const monthly = (report?.monthly ?? []).map((row) => ({...row, label: monthLabel(row.month)}));
	const bloodGroups = REQUEST_BLOOD_GROUPS.map((group) => ({bloodGroup: group, count: report?.requestsByBloodGroup.find((row) => row.bloodGroup === group)?.count ?? 0}));
	const stages = STAGES.map((stage) => ({stage: stage.label, count: report?.outcomes[stage.key] ?? 0}));
	const totals = report?.totals;

	const exportCsv = () =>
		downloadCsv(
			`nearblood-report-${report?.range.from}-to-${report?.range.to}.csv`,
			monthly.map((row) => ({Month: row.month, "Blood requests": row.requests, "Certified donations": row.donations, "Donor self sign-ups": row.selfSignups, "Donors added by NGOs": row.ngoAdded})),
		);

	return (
		<div className="dashboard-page">
			<div className="flex flex-wrap items-start justify-between gap-4 mb-8">
				<div>
					<div className="text-2xl font-semibold mb-2">Reports & analytics</div>
					<div className="text-sm leading-[22px] text-gray-600">
						Platform-wide trends{report ? ` from ${dayjs(report.range.from).format("DD MMM YYYY")} to ${dayjs(report.range.to).format("DD MMM YYYY")}` : ""}. Defaults to the last 12 months.
					</div>
				</div>
				<div className="flex flex-wrap gap-3">
					<RangePicker
						format="DD MMM YYYY"
						onChange={(dates) => {
							const value = dates as [Dayjs | null, Dayjs | null] | null;
							setRange({from: value?.[0]?.format("YYYY-MM-DD"), to: value?.[1]?.format("YYYY-MM-DD")});
						}}
					/>
					<Button icon={<DownloadOutlined />} onClick={exportCsv} disabled={!monthly.length}>
						Export CSV
					</Button>
				</div>
			</div>

			<Spin spinning={loading}>
				<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
					<StatCard icon={<FileTextOutlined />} title="Blood Requests" value={totals?.requests ?? 0} hint={`${totals?.requestsClosed ?? 0} closed`} />
					<StatCard icon={<HeartOutlined />} title="Certified Donations" value={totals?.donations ?? 0} />
					<StatCard icon={<TeamOutlined />} title="New Donors" value={totals?.newDonors ?? 0} />
					<StatCard icon={<CalendarOutlined />} title="Camps Held" value={totals?.camps ?? 0} hint={`${totals?.campDonors ?? 0} donors · ${totals?.campUnits ?? 0} units`} />
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
					<ChartCard
						title="Blood Requests per Month"
						data={monthly}
						rowKey="month"
						columns={[
							{title: "Month", dataIndex: "label"},
							{title: "Requests", dataIndex: "requests", align: "right"},
						]}>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={monthly} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
								<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
								<XAxis dataKey="label" {...CHART_AXIS_PROPS} />
								<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
								<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
								<Bar dataKey="requests" name="Requests" fill={CHART_COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={24} />
							</BarChart>
						</ResponsiveContainer>
					</ChartCard>

					<ChartCard
						title="Certified Donations per Month"
						subtitle="Revoked certificates are not counted"
						data={monthly}
						rowKey="month"
						columns={[
							{title: "Month", dataIndex: "label"},
							{title: "Donations", dataIndex: "donations", align: "right"},
						]}>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={monthly} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
								<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
								<XAxis dataKey="label" {...CHART_AXIS_PROPS} />
								<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
								<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
								<Bar dataKey="donations" name="Donations" fill={CHART_COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={24} />
							</BarChart>
						</ResponsiveContainer>
					</ChartCard>

					<ChartCard
						title="New Donors per Month"
						subtitle="By how they joined"
						data={monthly}
						rowKey="month"
						columns={[
							{title: "Month", dataIndex: "label"},
							{title: "Self Sign-Up", dataIndex: "selfSignups", align: "right"},
							{title: "Added by NGO", dataIndex: "ngoAdded", align: "right"},
						]}>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={monthly} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
								<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
								<XAxis dataKey="label" {...CHART_AXIS_PROPS} />
								<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
								<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
								<Legend iconType="circle" wrapperStyle={{fontSize: 12}} formatter={(value) => <span style={{color: "#374151"}}>{value}</span>} />
								{/* White stroke = the 2px surface gap between stacked segments */}
								<Bar dataKey="ngoAdded" name="Added by NGO" stackId="donors" fill={CHART_COLORS.series2} stroke="#ffffff" strokeWidth={2} maxBarSize={24} />
								<Bar dataKey="selfSignups" name="Self sign-up" stackId="donors" fill={CHART_COLORS.series1} stroke="#ffffff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={24} />
							</BarChart>
						</ResponsiveContainer>
					</ChartCard>

					<ChartCard
						title="Requests by Blood Group"
						data={bloodGroups}
						rowKey="bloodGroup"
						columns={[
							{title: "Blood Group", dataIndex: "bloodGroup"},
							{title: "Requests", dataIndex: "count", align: "right"},
						]}>
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={bloodGroups} margin={{top: 8, right: 8, left: -16, bottom: 0}}>
								<CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
								<XAxis dataKey="bloodGroup" {...CHART_AXIS_PROPS} />
								<YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
								<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
								<Bar dataKey="count" name="Requests" fill={CHART_COLORS.brand} radius={[4, 4, 0, 0]} maxBarSize={24} />
							</BarChart>
						</ResponsiveContainer>
					</ChartCard>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
					<div className="lg:col-span-2">
						<ChartCard
							title="Where Requests Stand"
							subtitle="Current stage of requests raised in this period"
							height={240}
							data={stages}
							rowKey="stage"
							columns={[
								{title: "Stage", dataIndex: "stage"},
								{title: "Requests", dataIndex: "count", align: "right"},
							]}>
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={stages} layout="vertical" margin={{top: 0, right: 16, left: 24, bottom: 0}}>
									<CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
									<XAxis type="number" allowDecimals={false} {...CHART_AXIS_PROPS} />
									<YAxis type="category" dataKey="stage" width={120} {...CHART_AXIS_PROPS} />
									<Tooltip cursor={{fill: "rgba(0,0,0,0.04)"}} />
									<Bar dataKey="count" name="Requests" fill={CHART_COLORS.brand} radius={[0, 4, 4, 0]} maxBarSize={24} />
								</BarChart>
							</ResponsiveContainer>
						</ChartCard>
					</div>

					<Card
						className="lg:col-span-3 !rounded-xl"
						title={
							<span className="flex items-center gap-2">
								<BankOutlined /> Most active NGOs
							</span>
						}
						extra={<span className="text-xs text-gray-500">{totals?.newNgos ?? 0} NGOs approved in this period</span>}>
						<ResponsiveTable
							rowKey="id"
							size="small"
							pagination={false}
							dataSource={report?.topNgos ?? []}
							locale={{emptyText: "No NGO served a request in this period"}}
							columns={[
								{title: "NGO", dataIndex: "name"},
								{title: "Requests Served", dataIndex: "requestsServed", align: "right", width: 140},
								{
									title: "Certified Donations",
									dataIndex: "donations",
									align: "right",
									width: 160,
									render: (value: number) => (
										<span className="flex items-center justify-end gap-1">
											{value > 0 && <CheckCircleOutlined className="!text-green-600" />}
											{value}
										</span>
									),
								},
								{title: "Active Donors", dataIndex: "activeDonors", align: "right", width: 120},
							]}
						/>
					</Card>
				</div>
			</Spin>

			<RequestReport range={range} />
		</div>
	);
};

export default Page;
