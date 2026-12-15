"use client";

import React, {Suspense, useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {useRouter, useSearchParams} from "next/navigation";
import {App, Button, Descriptions, Drawer, Empty, Input, Select, Spin, Tabs, Tag} from "antd";
import type {ColumnsType, TablePaginationConfig} from "antd/es/table";
import {InfoCircleOutlined} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";
import {enquiryKindLabel} from "@/data/Company";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TCompanyRow = {
	id: string;
	name: string;
	type: string;
	employeeCount: string | null;
	contactName: string;
	contactEmail: string;
	contactPhone: string;
	csrInterest: boolean;
	approvedAt: string | null;
	rejectedAt: string | null;
	createdAt: string;
	_count: {Members: number};
};

type TCompanyDetail = TCompanyRow & {
	industry: string | null;
	registrationNo: string | null;
	website: string | null;
	address: string | null;
	designation: string | null;
	emailDomains: string[];
	requireWorkEmail: boolean;
	rejectReason: string | null;
	logoUrl: string | null;
	invitePath: string;
	Offices: {id: string; locationName: string}[];
	User: {name: string | null; email: string};
};

type TStats = {enrolled: number; registeredDonors: number; approvedDonors: number; unitsAllTime: number} | null;

type TEnquiry = {
	id: string;
	kind: string;
	status: "NEW" | "CONTACTED" | "CLOSED";
	companyId: string | null;
	name: string;
	companyName: string;
	email: string;
	phone: string | null;
	city: string | null;
	message: string | null;
	adminNote: string | null;
	createdAt: string;
};

const ENQUIRY_STATUS_COLOR = {NEW: "red", CONTACTED: "blue", CLOSED: "default"} as const;

const companyStatus = (company: {approvedAt: string | null; rejectedAt: string | null}) => (company.approvedAt ? <Tag color="green">Approved</Tag> : company.rejectedAt ? <Tag color="orange">Changes Asked</Tag> : <Tag color="gold">Pending</Tag>);

// Review drawer: details, approve or ask for changes
const CompanyReview = ({id, onChanged}: {id: string; onChanged: () => void}) => {
	const {message} = App.useApp();
	const [company, setCompany] = useState<TCompanyDetail | null>(null);
	const [stats, setStats] = useState<TStats>(null);
	const [reason, setReason] = useState("");
	const [saving, setSaving] = useState(false);

	const load = useCallback(() => {
		axios
			.get(`/api/v1/admin/companies/${id}`)
			.then(({data}) => {
				setCompany(data.company);
				setStats(data.stats);
			})
			.catch((error) => message.error(getErrorMessage(error)));
	}, [id, message]);

	useEffect(load, [load]);

	const review = async (action: "approve" | "reject") => {
		setSaving(true);
		try {
			await axios.patch(`/api/v1/admin/companies/${id}`, action === "approve" ? {action} : {action, reason});
			message.success(action === "approve" ? "Company approved" : "Changes requested");
			setReason("");
			load();
			onChanged();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSaving(false);
		}
	};

	if (!company) return <Spin className="!block !mx-auto !mt-10" />;

	return (
		<div className="space-y-5">
			<div className="flex items-center gap-3">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{company.logoUrl && <img src={company.logoUrl} alt="" className="max-h-10 max-w-[100px] object-contain" />}
				<div className="text-lg font-semibold">{company.name}</div>
				{companyStatus(company)}
			</div>

			<Descriptions column={1} size="small" bordered>
				<Descriptions.Item label="Type">{company.type}</Descriptions.Item>
				<Descriptions.Item label="Industry">{company.industry || "-"}</Descriptions.Item>
				<Descriptions.Item label="Employees">{company.employeeCount || "-"}</Descriptions.Item>
				<Descriptions.Item label="CIN / Registration No.">{company.registrationNo || "-"}</Descriptions.Item>
				<Descriptions.Item label="Website">{company.website || "-"}</Descriptions.Item>
				<Descriptions.Item label="Address">{company.address || "-"}</Descriptions.Item>
				<Descriptions.Item label="Offices">{company.Offices.map((office) => office.locationName).join("; ") || "-"}</Descriptions.Item>
				<Descriptions.Item label="Contact">
					{company.contactName}
					{company.designation ? `, ${company.designation}` : ""}
					<br />
					{company.contactEmail} · {company.contactPhone}
				</Descriptions.Item>
				<Descriptions.Item label="Signed in as">{company.User.email}</Descriptions.Item>
				<Descriptions.Item label="Work email domains">{company.emailDomains.length ? company.emailDomains.map((domain) => `@${domain}`).join(", ") : "-"}</Descriptions.Item>
				<Descriptions.Item label="Employees must confirm work email">{company.requireWorkEmail ? "Yes" : "No"}</Descriptions.Item>
				<Descriptions.Item label="Interested in CSR">{company.csrInterest ? "Yes" : "No"}</Descriptions.Item>
				<Descriptions.Item label="Registered">{dayjs(company.createdAt).format("DD MMM YYYY, hh:mm A")}</Descriptions.Item>
				{company.rejectReason && <Descriptions.Item label="Changes asked">{company.rejectReason}</Descriptions.Item>}
			</Descriptions>

			{stats && (
				<Descriptions column={2} size="small" bordered title="Programme">
					<Descriptions.Item label="Employees joined">{stats.enrolled}</Descriptions.Item>
					<Descriptions.Item label="Donor profiles">{stats.registeredDonors}</Descriptions.Item>
					<Descriptions.Item label="Approved donors">{stats.approvedDonors}</Descriptions.Item>
					<Descriptions.Item label="Units donated">{stats.unitsAllTime}</Descriptions.Item>
				</Descriptions>
			)}

			{!company.approvedAt && (
				<div className="rounded-xl border border-gray-200 p-4 space-y-3">
					<p className="text-sm text-gray-600 m-0">Check the company is real (website, CIN, work email of the contact person) before approving. Approved companies get an invite link for employees.</p>
					<Button type="primary" loading={saving} onClick={() => review("approve")}>
						Approve Company
					</Button>
					<Input.TextArea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="What should the company fix? (sent to them by email)" maxLength={500} />
					<Button danger loading={saving} disabled={reason.trim().length < 5} onClick={() => review("reject")}>
						Ask for Changes
					</Button>
				</div>
			)}
		</div>
	);
};

const CompaniesTab = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const openId = searchParams.get("company");
	const [data, setData] = useState<TCompanyRow[]>([]);
	const [loading, setLoading] = useState(false);
	const [search, setSearch] = useState("");
	const [status, setStatus] = useState<string | undefined>("pending");
	const [pagination, setPagination] = useState<TablePaginationConfig>({current: 1, pageSize: 10, total: 0, showSizeChanger: true});

	const fetchCompanies = useCallback(async (page = 1, limit = 10) => {
		setLoading(true);
		try {
			const {data: response} = await axios.get("/api/v1/admin/companies", {params: {page, limit, search: search || undefined, status}});
			setData(response.data);
			setPagination((prev) => ({...prev, current: response.meta.page, pageSize: response.meta.limit, total: response.meta.total}));
		} catch {
			setData([]);
		} finally {
			setLoading(false);
		}
	}, [search, status]);

	useEffect(() => {
		void fetchCompanies(1, pagination.pageSize ?? 10);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetchCompanies]);

	const setOpen = (id: string | null) => router.replace(id ? `/admin/company-management?company=${id}` : "/admin/company-management");

	const columns: ColumnsType<TCompanyRow> = [
		{
			title: "Company",
			key: "company",
			render: (_, record) => (
				<div className="flex flex-col">
					<strong className="text-gray-800">{record.name}</strong>
					<span className="text-xs text-gray-500">
						{record.type}
						{record.employeeCount ? ` · ${record.employeeCount} employees` : ""}
					</span>
				</div>
			),
		},
		{
			title: "Contact",
			key: "contact",
			render: (_, record) => (
				<div className="flex flex-col text-sm">
					<span>{record.contactName}</span>
					<span className="text-xs text-gray-500">{record.contactEmail}</span>
				</div>
			),
		},
		{title: "Employees Joined", key: "members", width: 140, render: (_, record) => record._count.Members},
		{title: "Registered", dataIndex: "createdAt", key: "createdAt", width: 130, render: (date: string) => dayjs(date).format("DD MMM YYYY")},
		{title: "Status", key: "status", width: 140, render: (_, record) => companyStatus(record)},
		{
			title: "Action",
			key: "action",
			width: 110,
			render: (_, record) => (
				<Button size="small" icon={<InfoCircleOutlined />} onClick={() => setOpen(record.id)}>
					Review
				</Button>
			),
		},
	];

	return (
		<>
			<div className="mb-4 flex flex-wrap gap-3">
				<Input.Search placeholder="Search company or contact" allowClear onSearch={setSearch} style={{width: 240}} />
				<Select
					placeholder="Status"
					allowClear
					value={status}
					style={{width: 170}}
					onChange={setStatus}
					options={[
						{value: "pending", label: "Pending"},
						{value: "approved", label: "Approved"},
						{value: "rejected", label: "Changes Asked"},
					]}
				/>
			</div>
			<ResponsiveTable rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagination} onChange={(p) => fetchCompanies(p.current ?? 1, p.pageSize ?? 10)} className="rounded-xl border border-gray-200 overflow-hidden" locale={{emptyText: <Empty description="No companies here yet" />}} />
			<Drawer open={!!openId} onClose={() => setOpen(null)} width={560} title="Company Registration" destroyOnHidden>
				{openId && <CompanyReview id={openId} onChanged={() => fetchCompanies(pagination.current ?? 1, pagination.pageSize ?? 10)} />}
			</Drawer>
		</>
	);
};

const EnquiriesTab = () => {
	const {message} = App.useApp();
	const [data, setData] = useState<TEnquiry[]>([]);
	const [loading, setLoading] = useState(false);
	const [status, setStatus] = useState<string | undefined>("NEW");
	const [pagination, setPagination] = useState<TablePaginationConfig>({current: 1, pageSize: 10, total: 0});
	const [notes, setNotes] = useState<Record<string, string>>({});

	const fetchEnquiries = useCallback(async (page = 1, limit = 10) => {
		setLoading(true);
		try {
			const {data: response} = await axios.get("/api/v1/admin/company-enquiries", {params: {page, limit, status}});
			setData(response.data);
			setPagination((prev) => ({...prev, current: response.meta.page, pageSize: response.meta.limit, total: response.meta.total}));
		} catch {
			setData([]);
		} finally {
			setLoading(false);
		}
	}, [status]);

	useEffect(() => {
		void fetchEnquiries();
	}, [fetchEnquiries]);

	const update = async (record: TEnquiry, nextStatus: TEnquiry["status"]) => {
		try {
			await axios.patch(`/api/v1/admin/company-enquiries/${record.id}`, {status: nextStatus, adminNote: notes[record.id] ?? record.adminNote ?? ""});
			message.success("Saved");
			void fetchEnquiries(pagination.current ?? 1, pagination.pageSize ?? 10);
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const columns: ColumnsType<TEnquiry> = [
		{
			title: "From",
			key: "from",
			render: (_, record) => (
				<div className="flex flex-col text-sm">
					<strong>{record.companyName}</strong>
					<span>
						{record.name}
						{record.city ? ` · ${record.city}` : ""}
					</span>
					<a href={`mailto:${record.email}`} className="text-xs">
						{record.email}
					</a>
					{record.phone && <span className="text-xs text-gray-500">{record.phone}</span>}
				</div>
			),
		},
		{
			title: "Topic",
			key: "kind",
			render: (_, record) => (
				<div className="text-sm">
					<Tag>{enquiryKindLabel(record.kind)}</Tag>
					{record.companyId && <Tag color="green">Registered company</Tag>}
					{record.message && <p className="mt-1 mb-0 whitespace-pre-line text-gray-600">{record.message}</p>}
				</div>
			),
		},
		{title: "Received", dataIndex: "createdAt", key: "createdAt", width: 130, render: (date: string) => dayjs(date).format("DD MMM YYYY")},
		{title: "Status", key: "status", width: 110, render: (_, record) => <Tag color={ENQUIRY_STATUS_COLOR[record.status]}>{record.status === "NEW" ? "New" : record.status === "CONTACTED" ? "Contacted" : "Closed"}</Tag>},
		{
			title: "Action",
			key: "action",
			width: 260,
			render: (_, record) => (
				<div className="flex flex-col gap-2">
					<Input.TextArea rows={2} placeholder="Internal note" defaultValue={record.adminNote ?? ""} onChange={(event) => setNotes((prev) => ({...prev, [record.id]: event.target.value}))} maxLength={1000} />
					<div className="flex gap-2">
						<Button size="small" onClick={() => update(record, "CONTACTED")}>
							Mark Contacted
						</Button>
						<Button size="small" onClick={() => update(record, "CLOSED")}>
							Close
						</Button>
					</div>
				</div>
			),
		},
	];

	return (
		<>
			<div className="mb-4">
				<Select
					placeholder="Status"
					allowClear
					value={status}
					style={{width: 170}}
					onChange={setStatus}
					options={[
						{value: "NEW", label: "New"},
						{value: "CONTACTED", label: "Contacted"},
						{value: "CLOSED", label: "Closed"},
					]}
				/>
			</div>
			<ResponsiveTable rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={pagination} onChange={(p) => fetchEnquiries(p.current ?? 1, p.pageSize ?? 10)} className="rounded-xl border border-gray-200 overflow-hidden" locale={{emptyText: <Empty description="No enquiries" />}} />
		</>
	);
};

const CompanyManagement = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const tab = searchParams.get("tab") === "enquiries" ? "enquiries" : "companies";

	return (
		<div className="dashboard-page">
			<PageHeader title="Companies" description="Companies running an employee blood donor programme, and enquiries from the For Companies page (programmes, office camps, CSR, donations)." />
			<Tabs
				activeKey={tab}
				onChange={(key) => router.replace(key === "enquiries" ? "/admin/company-management?tab=enquiries" : "/admin/company-management")}
				items={[
					{key: "companies", label: "Registrations", children: <CompaniesTab />},
					{key: "enquiries", label: "Enquiries", children: <EnquiriesTab />},
				]}
			/>
		</div>
	);
};

const Page = () => (
	<Suspense fallback={<Spin className="!block !mx-auto !mt-10" />}>
		<CompanyManagement />
	</Suspense>
);

export default Page;
