"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Avatar, Button, Dropdown, Input, Modal, Select, Tag, Tooltip, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import type {MenuProps} from "antd";
import {MoreOutlined} from "@ant-design/icons";
import {DONOR_STATUS_LABELS} from "@/data/Donor";
import {getErrorMessage} from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";
import Show from "@/components/Show";
import {accountLabel} from "@/data/PhoneLogin";

interface UserRecord {
	id: string;
	name: string | null;
	email: string;
	image: string | null;
	role: string | null;
	staffRole: string | null;
	status: string | null;
	createdAt: string;
	organisation: {id: string; name: string | null; approved: boolean} | null;
	donor: {id: string; status: keyof typeof DONOR_STATUS_LABELS; bloodGroup: string | null} | null;
	requestCount: number;
}

const ROLE_LABELS: Record<string, {label: string; color: string}> = {
	admin: {label: "Admin", color: "purple"},
	ngo: {label: "NGO", color: "blue"},
	user: {label: "Requester", color: "orange"},
	donor: {label: "Donor", color: "red"},
	none: {label: "No Role Yet", color: "default"},
};

// Not a role: NGO accounts whose NGO form was never submitted (filter + count only)
const FILTER_OPTIONS = [...Object.entries(ROLE_LABELS).map(([value, {label}]) => ({value, label})), {value: "ngo_unfinished", label: "NGO Form Not Submitted"}, {value: "donor_unfinished", label: "Donor Form Not Submitted"}];

const isUnfinishedNgo = (record: UserRecord) => record.role === "ngo" && !record.organisation;
const isUnfinishedDonor = (record: UserRecord) => record.role === "donor" && !record.donor;

type TUserAction = {status?: "active" | "suspended"; role?: "user" | "donor" | null};

const Page = () => {
	const [loading, setLoading] = useState(false);
	const [users, setUsers] = useState<UserRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(10);
	const [filters, setFilters] = useState<{search?: string; role?: string; status?: string}>({});
	const [pendingAction, setPendingAction] = useState<{user: UserRecord; action: TUserAction; title: string} | null>(null);
	const [reason, setReason] = useState("");
	const [saving, setSaving] = useState(false);

	const fetchUsers = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/users", {params: {page, pageSize, ...filters}});
			setUsers(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
			setRoleCounts(data?.roleCounts ?? {});
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, pageSize, filters]);

	useEffect(() => {
		void fetchUsers();
	}, [fetchUsers]);

	const updateFilter = (key: keyof typeof filters, value?: string) => {
		setPage(1);
		setFilters((prev) => ({...prev, [key]: value || undefined}));
	};

	const confirmAction = async () => {
		if (!pendingAction) return;
		try {
			setSaving(true);
			await axios.patch(`/api/v1/admin/users/${pendingAction.user.id}`, {...pendingAction.action, reason: reason || undefined});
			message.success("Account updated");
			setPendingAction(null);
			setReason("");
			void fetchUsers();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSaving(false);
		}
	};

	const getActions = (record: UserRecord): MenuProps["items"] => {
		const isPersonal = record.role === "user" || record.role === "donor" || !record.role || isUnfinishedNgo(record);
		const items: MenuProps["items"] = [];

		if (record.status === "suspended") {
			items.push({key: "activate", label: "Reactivate Account", onClick: () => setPendingAction({user: record, action: {status: "active"}, title: `Reactivate ${accountLabel(record.email)}?`})});
		} else {
			items.push({key: "suspend", danger: true, label: "Suspend Account", onClick: () => setPendingAction({user: record, action: {status: "suspended"}, title: `Suspend ${accountLabel(record.email)}? They won't be able to use NearBlood.`})});
		}

		if (isPersonal && record.organisation === null) {
			if (record.role !== "user") items.push({key: "to-user", label: "Make Requester", onClick: () => setPendingAction({user: record, action: {role: "user"}, title: `Make ${accountLabel(record.email)} a requester?`})});
			if (record.role !== "donor") items.push({key: "to-donor", label: "Make Donor", onClick: () => setPendingAction({user: record, action: {role: "donor"}, title: `Make ${accountLabel(record.email)} a donor? They'll be asked to complete donor sign-up.`})});
			if (record.role && !record.donor) items.push({key: "reset", label: "Clear Role (Choose Again)", onClick: () => setPendingAction({user: record, action: {role: null}, title: `Clear ${accountLabel(record.email)}'s role? They'll pick a role on next sign-in.`})});
		}

		return items;
	};

	const columns: ColumnsType<UserRecord> = [
		{
			title: "Person",
			key: "person",
			width: 260,
			render: (_, record) => (
				<div className="flex items-center gap-3">
					<Avatar src={record.image || undefined}>{!record.image && (record.name ?? record.email).charAt(0)}</Avatar>
					<div className="min-w-0">
						<div className="font-medium truncate">{record.name ?? "-"}</div>
						<div className="text-xs text-gray-500 truncate">{accountLabel(record.email)}</div>
					</div>
				</div>
			),
		},
		{
			title: "Role",
			dataIndex: "role",
			width: 130,
			render: (role: string | null) => {
				const tag = ROLE_LABELS[role ?? "none"] ?? ROLE_LABELS.none;
				return <Tag color={tag.color}>{tag.label}</Tag>;
			},
		},
		{
			title: "Linked To",
			key: "linked",
			width: 230,
			render: (_, record) => (
				<div className="flex flex-wrap gap-1">
					{record.organisation && <Tag color={record.organisation.approved ? "blue" : "gold"}>{record.organisation.name}{record.organisation.approved ? "" : " (pending)"}</Tag>}
					{record.donor && <Tag color={DONOR_STATUS_LABELS[record.donor.status].color}>Donor {record.donor.bloodGroup} · {DONOR_STATUS_LABELS[record.donor.status].label}</Tag>}
					{record.requestCount > 0 && <Tag>{record.requestCount} request(s)</Tag>}
					{isUnfinishedNgo(record) && (
						<Tooltip title="Picked “Register Your NGO” at sign-up but never submitted the NGO form. They get reminder emails; if they meant to be a donor, use Make Donor.">
							<Tag color="orange">NGO Form Not Submitted</Tag>
						</Tooltip>
					)}
					{isUnfinishedDonor(record) && (
						<Tooltip title="Picked “Become a donor” at sign-up but never submitted the donor form. They get reminder emails on day 1 and day 7.">
							<Tag color="orange">Donor Form Not Submitted</Tag>
						</Tooltip>
					)}
					{!record.organisation && !record.donor && record.requestCount === 0 && !isUnfinishedNgo(record) && !isUnfinishedDonor(record) && <span className="text-gray-400">-</span>}
				</div>
			),
		},
		{title: "Status", dataIndex: "status", width: 110, render: (status: string | null) => (status === "suspended" ? <Tag color="red">Suspended</Tag> : <Tag color="green">Active</Tag>)},
		{title: "Joined", dataIndex: "createdAt", width: 120, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
		{
			title: "",
			key: "actions",
			width: 60,
			render: (_, record) =>
				record.role === "admin" ? (
					<span className="text-xs text-gray-400">Staff</span>
				) : (
					<Dropdown menu={{items: getActions(record)}} trigger={["click"]}>
						<Button type="text" icon={<MoreOutlined />} aria-label="Account Actions" />
					</Dropdown>
				),
		},
	];

	return (
		<div className="dashboard-page">
			<PageHeader title="Users" description={<>All accounts on NearBlood. Suspend misuse, or fix someone&apos;s role. Admin access is managed under Staff management.</>} />

			<div className="flex flex-wrap gap-2 mb-6">
				{Object.entries(ROLE_LABELS).map(([key, {label, color}]) => (
					<Tag key={key} color={color} className="!text-sm !px-3 !py-1">
						{label}: {roleCounts[key] ?? 0}
					</Tag>
				))}
				<Show IF={(roleCounts.ngo_unfinished ?? 0) > 0}>
					<Tag color="orange" className="!text-sm !px-3 !py-1">
						NGO Form Not Submitted: {roleCounts.ngo_unfinished}
					</Tag>
				</Show>
				<Show IF={(roleCounts.donor_unfinished ?? 0) > 0}>
					<Tag color="orange" className="!text-sm !px-3 !py-1">
						Donor Form Not Submitted: {roleCounts.donor_unfinished}
					</Tag>
				</Show>
			</div>

			<div className="flex flex-wrap gap-3 mb-6">
				<Input.Search placeholder="Name or email" allowClear onSearch={(value) => updateFilter("search", value.trim())} className="!w-[280px]" />
				<Select placeholder="Role" allowClear className="w-[220px]" onChange={(value) => updateFilter("role", value)} options={FILTER_OPTIONS} />
				<Select
					placeholder="Status"
					allowClear
					className="w-[140px]"
					onChange={(value) => updateFilter("status", value)}
					options={[
						{value: "active", label: "Active"},
						{value: "suspended", label: "Suspended"},
					]}
				/>
			</div>

			<ResponsiveTable
				rowKey="id"
				columns={columns}
				dataSource={users}
				loading={loading}
				scroll={{x: 1000}}
				pagination={{
					current: page,
					pageSize,
					total,
					showSizeChanger: true,
					showTotal: (count) => `Total ${count} accounts`,
					onChange: (newPage, newPageSize) => {
						setPage(newPage);
						setPageSize(newPageSize);
					},
				}}
			/>

			<Modal
				open={!!pendingAction}
				title={pendingAction?.title}
				okText="Confirm"
				okButtonProps={{danger: pendingAction?.action.status === "suspended"}}
				confirmLoading={saving}
				onOk={confirmAction}
				onCancel={() => {
					setPendingAction(null);
					setReason("");
				}}>
				<label className="block font-medium mb-1 text-gray-600">Reason (kept in the logs)</label>
				<Input.TextArea rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
			</Modal>
		</div>
	);
};

export default Page;
