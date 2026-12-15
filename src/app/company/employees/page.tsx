"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Alert, Empty, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TMember = {name: string; department: string | null; office: string | null; bloodGroup: string | null; donorStatus: string | null; units: number; joinedAt: string};

const DONOR_STATUS: Record<string, {color: string; label: string}> = {
	APPROVED: {color: "green", label: "Approved Donor"},
	PENDING: {color: "gold", label: "Awaiting NGO"},
	REJECTED: {color: "default", label: "Not Approved"},
};

// Employees who chose to share their name with the company
const Page = () => {
	const [members, setMembers] = useState<TMember[]>([]);
	const [hidden, setHidden] = useState(0);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		axios
			.get("/api/v1/company/overview")
			.then(({data}) => {
				setMembers(data.namedMembers);
				setHidden(data.hiddenMembers);
			})
			.catch((error) => message.error(getErrorMessage(error)))
			.finally(() => setLoading(false));
	}, []);

	const columns: ColumnsType<TMember> = [
		{title: "Name", dataIndex: "name", key: "name", render: (name: string) => <strong>{name}</strong>},
		{title: "Department", dataIndex: "department", key: "department", render: (value: string | null) => value || "-"},
		{title: "Office", dataIndex: "office", key: "office", render: (value: string | null) => value || "-"},
		{title: "Blood Group", dataIndex: "bloodGroup", key: "bloodGroup", render: (value: string | null) => value || <span className="text-gray-400">Not shared</span>},
		{title: "Donor Status", dataIndex: "donorStatus", key: "donorStatus", render: (value: string | null) => (value ? <Tag color={DONOR_STATUS[value]?.color}>{DONOR_STATUS[value]?.label ?? value}</Tag> : <Tag>Profile Not Finished</Tag>)},
		{title: "Units Donated", dataIndex: "units", key: "units", align: "right"},
		{title: "Joined", dataIndex: "joinedAt", key: "joinedAt", render: (date: string) => dayjs(date).format("DD MMM YYYY")},
	];

	return (
		<div className="dashboard-page">
			<PageHeader title="Employees" description="Employees who joined your programme and agreed to show you their name. Contact details are never shared; NearBlood and the employee's NGO contact donors only when a patient needs them." />
			{hidden > 0 && <Alert type="info" showIcon className="!mb-4" message={`${hidden} more employee${hidden === 1 ? "" : "s"} joined privately`} description="They're counted in your dashboard totals but chose not to share their name." />}
			<ResponsiveTable rowKey={(record) => `${record.name}-${record.joinedAt}`} columns={columns} dataSource={members} loading={loading} pagination={{pageSize: 20}} className="rounded-xl border border-gray-200 overflow-hidden" locale={{emptyText: <Empty description="No employees have shared their name yet" />}} />
		</div>
	);
};

export default Page;
