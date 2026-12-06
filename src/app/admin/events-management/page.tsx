"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Input, Progress, Segmented, Select, Switch, Tag, Tooltip, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {CalendarOutlined, HeartOutlined, StarOutlined, TeamOutlined} from "@ant-design/icons";
import StatCard from "@/components/StatCard";
import {getErrorMessage} from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";

interface CampRecord {
	id: string;
	eventName: string;
	eventDate: string;
	venueName: string | null;
	status: "ACTIVE" | "ONGOING" | "CLOSED";
	isFeatured: boolean;
	donorsRequired: number | null;
	registeredDonors: number;
	actualDonors: number;
	unitsCollected: number;
	Organisation: {id: string; name: string | null};
}

type TSummary = {totalCamps: number; upcomingCamps: number; featuredUpcoming: number; registeredDonors: number; actualDonors: number; unitsCollected: number};

const STATUS_TAGS: Record<CampRecord["status"], {label: string; color: string}> = {
	ACTIVE: {label: "Upcoming", color: "processing"},
	ONGOING: {label: "Ongoing", color: "success"},
	CLOSED: {label: "Closed", color: "default"},
};

const Page = () => {
	const [loading, setLoading] = useState(false);
	const [camps, setCamps] = useState<CampRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [summary, setSummary] = useState<TSummary | null>(null);
	const [organisations, setOrganisations] = useState<{id: string; name: string | null}[]>([]);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [filters, setFilters] = useState<{search?: string; status?: string; organisationId?: string; when?: string; featured?: string}>({when: "upcoming"});
	const [savingId, setSavingId] = useState<string | null>(null);

	const fetchCamps = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/events", {params: {page, pageSize, ...filters}});
			setCamps(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
			setSummary(data?.summary ?? null);
			setOrganisations(data?.organisations ?? []);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, pageSize, filters]);

	useEffect(() => {
		void fetchCamps();
	}, [fetchCamps]);

	const updateFilter = (key: keyof typeof filters, value?: string) => {
		setPage(1);
		setFilters((prev) => ({...prev, [key]: value || undefined}));
	};

	const toggleFeatured = async (record: CampRecord, isFeatured: boolean) => {
		try {
			setSavingId(record.id);
			await axios.patch(`/api/v1/admin/events/${record.id}`, {isFeatured});
			setCamps((prev) => prev.map((camp) => (camp.id === record.id ? {...camp, isFeatured} : camp)));
			message.success(isFeatured ? "Camp will be shown on the home page" : "Camp removed from the home page");
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSavingId(null);
		}
	};

	const columns: ColumnsType<CampRecord> = [
		{title: "Date", dataIndex: "eventDate", width: 120, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
		{
			title: "Camp",
			key: "camp",
			render: (_, record) => (
				<div>
					<div className="font-medium">{record.eventName}</div>
					<div className="text-xs text-gray-500">
						{record.Organisation.name} · {record.venueName ?? "-"}
					</div>
				</div>
			),
		},
		{title: "Status", dataIndex: "status", width: 110, render: (status: CampRecord["status"]) => <Tag color={STATUS_TAGS[status].color}>{STATUS_TAGS[status].label}</Tag>},
		{
			title: "Registered",
			key: "registered",
			width: 170,
			render: (_, record) => (
				<div>
					<div className="text-xs text-gray-500">
						{record.registeredDonors}
						{record.donorsRequired ? ` / ${record.donorsRequired}` : ""}
					</div>
					{record.donorsRequired ? <Progress percent={Math.round((record.registeredDonors / record.donorsRequired) * 100)} showInfo={false} size="small" strokeColor="#ef4444" /> : null}
				</div>
			),
		},
		{title: "Donated", key: "donated", width: 120, render: (_, record) => `${record.actualDonors} · ${record.unitsCollected} u`},
		{
			title: (
				<Tooltip title="Featured upcoming camps appear on the public home page">
					<span>Featured</span>
				</Tooltip>
			),
			key: "featured",
			width: 100,
			render: (_, record) => <Switch size="small" checked={record.isFeatured} loading={savingId === record.id} disabled={record.status === "CLOSED"} onChange={(checked) => toggleFeatured(record, checked)} aria-label="Feature on Home Page" />,
		},
	];

	return (
		<div className="dashboard-page">
			<PageHeader title="Blood Donation Camps" description={<>Blood donation camps run by every NGO. Feature upcoming camps to show them on the home page.</>} />

			<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
				<StatCard icon={<CalendarOutlined />} title="Upcoming Camps" value={summary?.upcomingCamps ?? 0} hint={`${summary?.totalCamps ?? 0} camps in total`} />
				<StatCard icon={<StarOutlined />} title="Featured Upcoming" value={summary?.featuredUpcoming ?? 0} />
				<StatCard icon={<TeamOutlined />} title="Donor Registrations" value={summary?.registeredDonors ?? 0} />
				<StatCard icon={<HeartOutlined />} title="Donated at Camps" value={summary?.actualDonors ?? 0} hint={`${summary?.unitsCollected ?? 0} units collected`} />
			</div>

			<div className="flex flex-wrap gap-3 mb-6 items-center">
				<Segmented
					value={filters.when ?? "all"}
					onChange={(value) => updateFilter("when", value === "all" ? undefined : String(value))}
					options={[
						{label: "Upcoming", value: "upcoming"},
						{label: "Past", value: "past"},
						{label: "All", value: "all"},
					]}
				/>
				<Input.Search placeholder="Camp, venue or NGO" allowClear onSearch={(value) => updateFilter("search", value.trim())} className="!w-[260px]" />
				<Select placeholder="Status" allowClear className="w-[140px]" onChange={(value) => updateFilter("status", value)} options={Object.entries(STATUS_TAGS).map(([value, {label}]) => ({value, label}))} />
				<Select placeholder="NGO" allowClear showSearch optionFilterProp="label" className="w-[220px]" onChange={(value) => updateFilter("organisationId", value)} options={organisations.map((organisation) => ({value: organisation.id, label: organisation.name ?? organisation.id}))} />
				<Select
					placeholder="Featured"
					allowClear
					className="w-[140px]"
					onChange={(value) => updateFilter("featured", value)}
					options={[{value: "yes", label: "Featured Only"}]}
				/>
			</div>

			<ResponsiveTable
				rowKey="id"
				columns={columns}
				dataSource={camps}
				loading={loading}
				scroll={{x: 1000}}
				locale={{emptyText: "No camps match"}}
				pagination={{
					current: page,
					pageSize,
					total,
					showSizeChanger: true,
					showTotal: (count) => `Total ${count} camps`,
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
