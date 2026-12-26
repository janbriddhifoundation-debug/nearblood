"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Card, Spin, message} from "antd";
import {CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, EyeOutlined, HeartOutlined, HourglassOutlined, StopOutlined, TeamOutlined} from "@ant-design/icons";
import ResponsiveTable from "@/components/ResponsiveTable";
import StatCard from "@/components/StatCard";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {waitingText} from "@/utils/waitingText";

type TRequestReport = {
	speed: {total: number; opened: number; openedMinutes: number | null; responded: number; respondedMinutes: number | null; confirmed: number; confirmedMinutes: number | null};
	outcomes: {open: number; fulfilled: number; expired: number; cancelled: number};
	cancelReasons: {reason: string; count: number}[];
	ngos: {id: string; name: string | null; alerted: number; opened: number; responded: number; unanswered: number}[];
	uncoveredAreas: {area: string; requests: number; lastAt: string}[];
};

const time = (minutes: number | null | undefined) => (minutes === null || minutes === undefined ? "-" : waitingText(minutes));

// How blood requests are being answered, for the dates chosen on the Reports page
const RequestReport = ({range}: {range: {from?: string; to?: string}}) => {
	const [loading, setLoading] = useState(true);
	const [report, setReport] = useState<TRequestReport | null>(null);

	const fetchReport = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/reports/requests", {params: range});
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

	const {speed, outcomes} = report ?? {};
	const of = (count?: number) => `${count ?? 0} of ${speed?.total ?? 0} requests`;

	return (
		<section className="mt-10">
			<h2 className="text-xl font-semibold text-ink mb-1">How requests are answered</h2>
			<p className="text-sm text-gray-600 mb-5">Average times are counted from when the family sent the request. Opening by NGOs is recorded since 26 Dec 2026.</p>
			<Spin spinning={loading}>
				<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
					<StatCard icon={<HourglassOutlined />} title="Still Open" value={outcomes?.open ?? 0} />
					<StatCard icon={<CheckCircleOutlined />} title="Fulfilled" value={outcomes?.fulfilled ?? 0} />
					<StatCard icon={<CloseCircleOutlined />} title="Expired" value={outcomes?.expired ?? 0} />
					<StatCard icon={<StopOutlined />} title="Closed Without a Donation" value={outcomes?.cancelled ?? 0} />
				</div>
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
					<StatCard icon={<EyeOutlined />} title="Until an NGO Opened It" value={time(speed?.openedMinutes)} hint={of(speed?.opened)} />
					<StatCard icon={<ClockCircleOutlined />} title="Until an NGO Asked or Confirmed a Donor" value={time(speed?.respondedMinutes)} hint={of(speed?.responded)} />
					<StatCard icon={<HeartOutlined />} title="Until a Donor Was Confirmed" value={time(speed?.confirmedMinutes)} hint={of(speed?.confirmed)} />
				</div>
				<div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
					<Card
						className="lg:col-span-3 !rounded-xl"
						title={
							<span className="flex items-center gap-2">
								<TeamOutlined /> NGO responses, most unanswered first
							</span>
						}
					>
						<ResponsiveTable
							rowKey="id"
							size="small"
							dataSource={report?.ngos ?? []}
							pagination={(report?.ngos.length ?? 0) > 10 ? {pageSize: 10, showSizeChanger: false} : false}
							locale={{emptyText: "No NGO was alerted in this period"}}
							columns={[
								{title: "NGO", dataIndex: "name"},
								{title: "Alerted", dataIndex: "alerted", align: "right"},
								{title: "Opened", dataIndex: "opened", align: "right"},
								{title: "Asked or Confirmed a Donor", dataIndex: "responded", align: "right"},
								{title: "Unanswered", dataIndex: "unanswered", align: "right", render: (value: number) => <span className={value ? "font-semibold text-brand" : ""}>{value}</span>},
							]}
						/>
					</Card>
					<div className="lg:col-span-2 flex flex-col gap-6">
						<Card className="!rounded-xl" title="Areas with requests but no NGO">
							<ResponsiveTable
								rowKey="area"
								size="small"
								dataSource={report?.uncoveredAreas ?? []}
								pagination={(report?.uncoveredAreas.length ?? 0) > 8 ? {pageSize: 8, showSizeChanger: false} : false}
								locale={{emptyText: "Every request had an NGO nearby"}}
								columns={[
									{title: "Area", dataIndex: "area"},
									{title: "Requests", dataIndex: "requests", align: "right"},
									{title: "Latest", dataIndex: "lastAt", render: (value: string) => dayjs(value).format("D MMM YYYY")},
								]}
							/>
						</Card>
						<Card className="!rounded-xl" title="Why requests were closed">
							<ResponsiveTable
								rowKey="reason"
								size="small"
								dataSource={report?.cancelReasons ?? []}
								pagination={false}
								locale={{emptyText: "None were closed"}}
								columns={[
									{title: "Reason", dataIndex: "reason"},
									{title: "Requests", dataIndex: "count", align: "right"},
								]}
							/>
						</Card>
					</div>
				</div>
			</Spin>
		</section>
	);
};

export default RequestReport;
