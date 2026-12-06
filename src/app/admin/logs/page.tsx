"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import type {Dayjs} from "dayjs";
import {DatePicker, Input, Select, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {getErrorMessage} from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";

const {RangePicker} = DatePicker;

interface AuditLogRecord {
	id: string;
	actorEmail: string | null;
	actorRole: string | null;
	action: string;
	entityType: string;
	entityId: string | null;
	summary: string;
	metadata: unknown;
	createdAt: string;
}

// Colour actions by what they do
function getActionColor(action: string) {
	if (/REJECT|REVOK|SUSPEND|REMOVED|DELETE/.test(action)) return "red";
	if (/APPROV|VERIF|ACTIVAT|ISSUED|ADDED/.test(action)) return "green";
	if (/SETTINGS|ROLE|STAFF/.test(action)) return "purple";
	return "blue";
}

const Page = () => {
	const [loading, setLoading] = useState(false);
	const [logs, setLogs] = useState<AuditLogRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(20);
	const [filterOptions, setFilterOptions] = useState<{actions: string[]; entityTypes: string[]}>({actions: [], entityTypes: []});
	const [filters, setFilters] = useState<{action?: string; entityType?: string; search?: string; from?: string; to?: string}>({});

	const fetchLogs = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/logs", {params: {page, pageSize, ...filters}});
			setLogs(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
			setFilterOptions(data?.filters ?? {actions: [], entityTypes: []});
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, pageSize, filters]);

	useEffect(() => {
		void fetchLogs();
	}, [fetchLogs]);

	const updateFilters = (next: Partial<typeof filters>) => {
		setPage(1);
		setFilters((prev) => ({...prev, ...next}));
	};

	const columns: ColumnsType<AuditLogRecord> = [
		{title: "When", dataIndex: "createdAt", width: 170, render: (value: string) => dayjs(value).format("DD MMM YYYY, hh:mm A")},
		{
			title: "Who",
			key: "actor",
			width: 220,
			render: (_, record) => (
				<div>
					<div className="truncate">{record.actorEmail ?? "System"}</div>
					{record.actorRole && <div className="text-xs text-gray-500 capitalize">{record.actorRole}</div>}
				</div>
			),
		},
		{title: "Action", dataIndex: "action", width: 220, render: (value: string) => <Tag color={getActionColor(value)}>{value.replaceAll("_", " ").toLowerCase()}</Tag>},
		{title: "What", dataIndex: "summary"},
		{title: "Record", key: "entity", width: 200, render: (_, record) => <span className="text-xs text-gray-500">{record.entityType}{record.entityId ? ` · ${record.entityId}` : ""}</span>},
	];

	return (
		<div className="dashboard-page">
			<PageHeader title="Activity Log" description={<>Who did what: approvals, rejections, certificates, role and settings changes, and messages sent.</>} />

			<div className="flex flex-wrap gap-3 mb-6">
				<Input.Search placeholder="Search summary, email or record ID" allowClear onSearch={(value) => updateFilters({search: value.trim() || undefined})} className="!w-[300px]" />
				<Select placeholder="Action" allowClear showSearch className="w-[230px]" onChange={(value) => updateFilters({action: value})} options={filterOptions.actions.map((action) => ({value: action, label: action.replaceAll("_", " ").toLowerCase()}))} />
				<Select placeholder="Record type" allowClear className="w-[180px]" onChange={(value) => updateFilters({entityType: value})} options={filterOptions.entityTypes.map((type) => ({value: type, label: type}))} />
				<RangePicker
					onChange={(dates) => {
						const range = dates as [Dayjs | null, Dayjs | null] | null;
						updateFilters({from: range?.[0]?.format("YYYY-MM-DD"), to: range?.[1]?.format("YYYY-MM-DD")});
					}}
				/>
			</div>

			<ResponsiveTable
				rowKey="id"
				columns={columns}
				dataSource={logs}
				loading={loading}
				scroll={{x: 1000}}
				expandable={{
					rowExpandable: (record) => !!record.metadata,
					expandedRowRender: (record) => <pre className="text-xs bg-gray-50 p-3 rounded-lg overflow-x-auto m-0">{JSON.stringify(record.metadata, null, 2)}</pre>,
				}}
				locale={{emptyText: "No log entries yet. Actions are recorded from now on."}}
				pagination={{
					current: page,
					pageSize,
					total,
					showSizeChanger: true,
					showTotal: (count) => `Total ${count} entries`,
					onChange: (newPage, newPageSize) => {
						setPage(newPage);
						setPageSize(newPageSize);
					},
				}}
			/>
		</div>
	);
};

export default Page;
