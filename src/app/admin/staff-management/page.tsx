"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {useFormik} from "formik";
import {Alert, Avatar, Button, Card, Input, Modal, Popconfirm, Select, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {UserAddOutlined} from "@ant-design/icons";
import {useUserStore} from "@/stores/useUserStore";
import {STAFF_ROLES, TStaffRole} from "@/utils/adminPermissions";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {zodFormikValidate} from "@/utils/zodFormikValidate";
import {staffInviteSchema} from "@/validationSchema/adminSchema";
import ResponsiveTable from "@/components/ResponsiveTable";

interface StaffRecord {
	id: string;
	name: string | null;
	email: string;
	image: string | null;
	staffRole: TStaffRole;
	status: string | null;
	createdAt: string;
}

const ROLE_COLORS: Record<TStaffRole, string> = {super_admin: "purple", moderator: "blue", support: "green"};

const Page = () => {
	const currentUserId = useUserStore((state) => state.user?.id);
	const [loading, setLoading] = useState(false);
	const [staff, setStaff] = useState<StaffRecord[]>([]);
	const [inviteOpen, setInviteOpen] = useState(false);

	const fetchStaff = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/staff");
			setStaff(data?.data ?? []);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchStaff();
	}, [fetchStaff]);

	const formik = useFormik<{email: string; staffRole: string}>({
		initialValues: {email: "", staffRole: "support"},
		validate: zodFormikValidate(staffInviteSchema),
		onSubmit: async (values, {resetForm}) => {
			try {
				const {data} = await axios.post("/api/v1/admin/staff", values);
				message.success(data?.invited ? `${values.email} will get admin access when they first sign in with Google` : `${values.email} now has admin access`);
				resetForm();
				setInviteOpen(false);
				void fetchStaff();
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	const changeRole = async (record: StaffRecord, staffRole: TStaffRole) => {
		try {
			await axios.patch(`/api/v1/admin/staff/${record.id}`, {staffRole});
			message.success("Staff role updated");
			void fetchStaff();
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const removeStaff = async (record: StaffRecord) => {
		try {
			await axios.delete(`/api/v1/admin/staff/${record.id}`);
			message.success(`${record.email} no longer has admin access`);
			void fetchStaff();
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const columns: ColumnsType<StaffRecord> = [
		{
			title: "Staff Member",
			key: "member",
			render: (_, record) => (
				<div className="flex items-center gap-3">
					<Avatar src={record.image || undefined}>{!record.image && (record.name ?? record.email).charAt(0)}</Avatar>
					<div className="min-w-0">
						<div className="font-medium truncate">
							{record.name ?? <span className="text-gray-400">Hasn&apos;t signed in yet</span>} {record.id === currentUserId && <Tag>You</Tag>}
						</div>
						<div className="text-xs text-gray-500 truncate">{record.email}</div>
					</div>
				</div>
			),
		},
		{
			title: "Role",
			dataIndex: "staffRole",
			width: 200,
			render: (staffRole: TStaffRole, record) =>
				record.id === currentUserId ? (
					<Tag color={ROLE_COLORS[staffRole]}>{STAFF_ROLES.find((role) => role.value === staffRole)?.label}</Tag>
				) : (
					<Select size="small" className="w-[160px]" value={staffRole} onChange={(value) => changeRole(record, value)} options={STAFF_ROLES.map((role) => ({value: role.value, label: role.label}))} />
				),
		},
		{title: "Added", dataIndex: "createdAt", width: 130, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
		{
			title: "",
			key: "remove",
			width: 120,
			render: (_, record) =>
				record.id === currentUserId ? null : (
					<Popconfirm title={`Remove ${record.email} from staff?`} description="They keep their account but lose admin access." okText="Remove" okButtonProps={{danger: true}} onConfirm={() => removeStaff(record)}>
						<Button size="small" danger>
							Remove
						</Button>
					</Popconfirm>
				),
		},
	];

	return (
		<div className="dashboard-page">
			<div className="flex flex-wrap items-start justify-between gap-4 mb-8">
				<div>
					<div className="text-2xl font-semibold mb-2">Staff management</div>
					<div className="text-sm leading-[22px] text-gray-600">Who can use the admin dashboard, and what they can do.</div>
				</div>
				<Button type="primary" icon={<UserAddOutlined />} onClick={() => setInviteOpen(true)}>
					Add Staff Member
				</Button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
				{STAFF_ROLES.map((role) => (
					<Card key={role.value} size="small" className="!rounded-xl">
						<Tag color={ROLE_COLORS[role.value]}>{role.label}</Tag>
						<p className="text-sm text-gray-600 mt-2 mb-0">{role.description}</p>
					</Card>
				))}
			</div>

			<ResponsiveTable rowKey="id" columns={columns} dataSource={staff} loading={loading} scroll={{x: 700}} pagination={false} />

			<Modal title="Add Staff Member" open={inviteOpen} okText="Give Access" confirmLoading={formik.isSubmitting} onOk={() => formik.handleSubmit()} onCancel={() => setInviteOpen(false)} destroyOnHidden>
				<div className="space-y-4 py-2">
					<Alert type="info" showIcon message="Use the Google email they'll sign in with. A Google account that's already an NGO or donor can't be staff." />
					<div>
						<label className="block font-medium mb-1 text-gray-600">Google email</label>
						<Input name="email" placeholder="name@gmail.com" value={formik.values.email} onChange={formik.handleChange} onBlur={formik.handleBlur} />
						{formik.touched.email && formik.errors.email && <div className="text-red-500 text-xs py-1">{formik.errors.email}</div>}
					</div>
					<div>
						<label className="block font-medium mb-1 text-gray-600">Role</label>
						<Select className="w-full" value={formik.values.staffRole} onChange={(value) => formik.setFieldValue("staffRole", value)} options={STAFF_ROLES.map((role) => ({value: role.value, label: `${role.label} - ${role.description}`}))} />
					</div>
				</div>
			</Modal>
		</div>
	);
};

export default Page;
