"use client";

import React, {useCallback, useEffect, useState} from "react";
import {useSearchParams} from "next/navigation";
import Link from "next/link";
import axios from "axios";
import dayjs from "dayjs";
import {Badge, Button, Checkbox, Input, Segmented, Select, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";
import UrgencyTag from "@/components/UrgencyTag";
import {REQUEST_BLOOD_GROUPS} from "@/data/Others";
import {ATTENTION_LABELS, closeReasonLabel} from "@/data/RequestEvents";
import {getRequestStatus, isOpenRequest, REQUEST_STATUS} from "@/data/RequestStatus";
import type {IAdminRequestRecord} from "@/types/adminRequestTypes";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {waitingText} from "@/utils/waitingText";

const shortArea = (locationName: string | null) => (locationName ?? "").split(",").slice(0, 3).join(",").trim() || "-";

const columns: ColumnsType<IAdminRequestRecord> = [
	{
		title: "Request",
		key: "request",
		render: (_, record) => (
			<div className="min-w-[150px]">
				<Link href={`/admin/blood-request-monitoring/${record.id}`} className="!text-brand font-medium">
					{record.id}
				</Link>
				<div className="text-xs text-gray-500">{dayjs(record.createdAt).format("D MMM YYYY, h:mm A")}</div>
				<div className="flex flex-wrap gap-1 mt-1">
					{record.attention.map((key) => (
						<Tag key={key} color="red" className="!m-0">
							{ATTENTION_LABELS[key]}
						</Tag>
					))}
				</div>
			</div>
		),
	},
	{
		title: "Status",
		key: "status",
		render: (_, record) => {
			const status = getRequestStatus(record.status);
			const open = isOpenRequest(record.status);
			const minutes = dayjs(open ? undefined : (record.statusAt ?? undefined)).diff(record.createdAt, "minute");
			return (
				<div>
					<Tag color={status.color} className="!m-0">
						{status.label}
					</Tag>
					{record.status === "REQUEST_CANCELLED" && <div className="text-xs text-gray-500 mt-1">{closeReasonLabel(record.closeReason)}</div>}
					<div className="text-xs text-gray-500 mt-1">{open ? `Waiting ${waitingText(minutes)}` : `After ${waitingText(minutes)}`}</div>
					{record.assignedTo && <div className="text-xs text-gray-500">With {record.assignedTo}</div>}
				</div>
			);
		},
	},	{
		title: "Needs",
		key: "needs",
		render: (_, record) => (
			<div>
				<div className="font-medium whitespace-nowrap">
					{record.bloodGroup ?? "-"}, {record.units ?? "-"} unit{record.units === 1 ? "" : "s"}
				</div>
				<div className="my-1">
					<UrgencyTag urgency={record.urgency} />
				</div>
				<div className="text-xs text-gray-500">{record.requirementDate ? `by ${dayjs(record.requirementDate).format("D MMM, h:mm A")}` : "-"}</div>
			</div>
		),
	},
	{
		title: "Hospital",
		key: "hospital",
		render: (_, record) => (
			<div className="min-w-[140px]">
				<div>{record.hospital ?? "-"}</div>
				<div className="text-xs text-gray-500">{shortArea(record.locationName)}</div>
			</div>
		),
	},
	{
		title: "Family",
		key: "family",
		render: (_, record) => (
			<div>
				<div>{record.patientName ?? "-"}</div>
				<div className="text-xs text-gray-500">Asked by {record.requesterName ?? "-"}</div>
				<div className="text-xs text-gray-500">{record.contact ?? "-"}</div>
			</div>
		),
	},



	{
		title: "Progress",
		key: "progress",
		render: (_, record) => (
			<div>
				<div>
					{record.ngosAlerted} NGO{record.ngosAlerted === 1 ? "" : "s"} alerted, {record.ngosViewed} opened it
				</div>
				<div className="text-xs text-gray-500">
					{record.donorsAsked} donor{record.donorsAsked === 1 ? "" : "s"} asked, {record.donorsSaidYes} said yes, {record.donorsConfirmed} confirmed
				</div>
				{record.directNgo && <div className="text-xs text-gray-500">Sent only to {record.directNgo}</div>}
			</div>
		),
	},
	{
		title: "Action",
		key: "action",
		render: (_, record) => (
			<Link href={`/admin/blood-request-monitoring/${record.id}`}>
				<Button>View</Button>
			</Link>
		),
	},
];

// Every blood request, and the ones our team should look at first
export default function BloodRequestMonitoringPage() {
	const searchParams = useSearchParams();
	const [loading, setLoading] = useState(false);
	const [requests, setRequests] = useState<IAdminRequestRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [attentionCount, setAttentionCount] = useState(0);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [attentionOnly, setAttentionOnly] = useState(searchParams.get("attention") === "1");
	const [filters, setFilters] = useState<{search?: string; status?: string; bloodGroup?: string; mine?: string}>({status: searchParams.get("status") || undefined});

	const fetchRequests = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/blood-request-monitoring", {params: {page, pageSize, ...filters, attention: attentionOnly ? "1" : undefined}});
			setRequests(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
			setAttentionCount(data?.attentionCount ?? 0);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, pageSize, filters, attentionOnly]);

	useEffect(() => {
		void fetchRequests();
	}, [fetchRequests]);

	const updateFilter = (key: keyof typeof filters, value?: string) => {
		setPage(1);
		setFilters((prev) => ({...prev, [key]: value || undefined}));
	};

	return (
		<div className="dashboard-page">
			<PageHeader title="Blood Requests" description="Every request, who was told about it and how far it got." actions={<Button onClick={fetchRequests}>Refresh</Button>} />

			<div className="mb-4">
				<Segmented
					value={attentionOnly ? "attention" : "all"}
					onChange={(value) => {
						setPage(1);
						setAttentionOnly(value === "attention");
					}}
					options={[
						{value: "all", label: "All Requests"},
						{
							value: "attention",
							label: (
								<span className="inline-flex items-center gap-2">
									Needs Attention <Badge count={attentionCount} />
								</span>
							),
						},
					]}
				/>
			</div>

			<div className="flex flex-wrap items-center gap-3 mb-6">
				<Input.Search placeholder="Request ID, phone, patient or hospital" allowClear onSearch={(value) => updateFilter("search", value.trim())} className="!w-full sm:!w-[320px]" />
				<Select placeholder="Status" allowClear className="w-[200px]" value={filters.status} onChange={(value) => updateFilter("status", value)} options={Object.entries(REQUEST_STATUS).map(([value, {label}]) => ({value, label}))} />
				<Select placeholder="Blood group" allowClear className="w-[140px]" onChange={(value) => updateFilter("bloodGroup", value)} options={REQUEST_BLOOD_GROUPS.map((group) => ({value: group, label: group}))} />
				<Checkbox onChange={(event) => updateFilter("mine", event.target.checked ? "1" : undefined)}>Assigned to me</Checkbox>
			</div>

			<ResponsiveTable
				rowKey="id"
				columns={columns}
				dataSource={requests}
				loading={loading}
				locale={{emptyText: attentionOnly ? "Nothing needs your attention right now" : "No requests found"}}
				pagination={{
					current: page,
					pageSize,
					total,
					showSizeChanger: true,
					showTotal: (count) => `Total ${count} request${count === 1 ? "" : "s"}`,
					onChange: (newPage, newPageSize) => {
						setPage(newPage);
						setPageSize(newPageSize);
					},
				}}
			/>
		</div>
	);
}
