"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import Link from "next/link";
import {useFormik} from "formik";
import {Button, Card, Input, Modal, Popconfirm, Segmented, Tabs, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {getErrorMessage} from "@/utils/getErrorMessage";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";

interface CertificateRecord {
	id: string;
	certificateNumber: string;
	generatedAt: string;
	revokedAt: string | null;
	revokeReason: string | null;
	requestId: string | null;
	donorName: string | null;
	donorBloodGroup: string | null;
	organisationName: string | null;
	hospital: string | null;
}

type TBranding = {certificateSignatoryName: string; certificateSignatoryTitle: string; certificateOrganisationLine: string};

function CertificatesTab() {
	const [loading, setLoading] = useState(false);
	const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [status, setStatus] = useState("all");
	const [search, setSearch] = useState("");
	const [searchInput, setSearchInput] = useState("");
	const [revoking, setRevoking] = useState<CertificateRecord | null>(null);
	const [revokeReason, setRevokeReason] = useState("");
	const [saving, setSaving] = useState(false);

	const fetchCertificates = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/certificates", {params: {page, pageSize: 10, status: status === "all" ? undefined : status, search: search || undefined}});
			setCertificates(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, status, search]);

	// Links from Proof control arrive with ?search=<request id>
	useEffect(() => {
		const fromUrl = new URLSearchParams(window.location.search).get("search");
		if (fromUrl) {
			setSearch(fromUrl);
			setSearchInput(fromUrl);
		}
	}, []);

	useEffect(() => {
		void fetchCertificates();
	}, [fetchCertificates]);

	const revoke = async () => {
		if (!revoking) return;
		try {
			setSaving(true);
			await axios.delete(`/api/v1/admin/certificates/${revoking.id}`, {data: {revokeReason}});
			message.success(`${revoking.certificateNumber} revoked`);
			setRevoking(null);
			setRevokeReason("");
			void fetchCertificates();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const restore = async (record: CertificateRecord) => {
		try {
			await axios.patch(`/api/v1/admin/certificates/${record.id}`);
			message.success(`${record.certificateNumber} restored`);
			void fetchCertificates();
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const columns: ColumnsType<CertificateRecord> = [
		{
			title: "Certificate",
			key: "number",
			width: 190,
			render: (_, record) => (
				<Link href={`/view-certificate/${encodeURIComponent(record.certificateNumber)}`} target="_blank" className="!text-gray-900 hover:!text-red-600 font-medium">
					{record.certificateNumber}
				</Link>
			),
		},
		{title: "Issued", dataIndex: "generatedAt", width: 120, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
		{title: "Donor", key: "donor", render: (_, record) => <span>{record.donorName ?? "-"} {record.donorBloodGroup && <Tag color="red">{record.donorBloodGroup}</Tag>}</span>},
		{title: "NGO", dataIndex: "organisationName", ellipsis: true, render: (value: string | null) => value ?? "-"},
		{title: "Request", key: "request", width: 200, render: (_, record) => <span className="text-xs text-gray-600">{record.requestId} · {record.hospital ?? "-"}</span>},
		{
			title: "Status",
			key: "status",
			width: 200,
			render: (_, record) =>
				record.revokedAt ? (
					<div>
						<Tag color="error">Revoked {dayjs(record.revokedAt).format("DD MMM")}</Tag>
						<div className="text-xs text-gray-500 mt-1">{record.revokeReason}</div>
					</div>
				) : (
					<Tag color="success">Valid</Tag>
				),
		},
		{
			title: "",
			key: "actions",
			width: 100,
			render: (_, record) =>
				record.revokedAt ? (
					<Popconfirm title={`Restore ${record.certificateNumber}?`} onConfirm={() => restore(record)}>
						<Button size="small">Restore</Button>
					</Popconfirm>
				) : (
					<Button size="small" danger onClick={() => setRevoking(record)}>
						Revoke
					</Button>
				),
		},
	];

	return (
		<div>
			<div className="flex flex-wrap gap-3 mb-6 items-center">
				<Segmented
					value={status}
					onChange={(value) => {
						setPage(1);
						setStatus(String(value));
					}}
					options={[
						{label: "All", value: "all"},
						{label: "Valid", value: "valid"},
						{label: "Revoked", value: "revoked"},
					]}
				/>
				<Input.Search
					placeholder="Certificate no., donor, NGO or request ID"
					allowClear
					value={searchInput}
					onChange={(e) => setSearchInput(e.target.value)}
					onSearch={(value) => {
						setPage(1);
						setSearch(value.trim());
					}}
					className="!w-[320px]"
				/>
			</div>

			<ResponsiveTable rowKey="id" columns={columns} dataSource={certificates} loading={loading} scroll={{x: 1100}} pagination={{current: page, pageSize: 10, total, onChange: setPage, showTotal: (count) => `Total ${count} certificates`}} />

			<Modal
				title={`Revoke ${revoking?.certificateNumber}?`}
				open={!!revoking}
				okText="Revoke Certificate"
				okButtonProps={{danger: true, disabled: revokeReason.trim().length < 5}}
				confirmLoading={saving}
				onOk={revoke}
				onCancel={() => {
					setRevoking(null);
					setRevokeReason("");
				}}>
				<p className="text-gray-600">Anyone scanning its QR code will see that it was revoked. The donor is notified and it stops counting as a donation.</p>
				<label className="block font-medium mb-1 text-gray-600">Reason</label>
				<Input.TextArea rows={3} maxLength={300} value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} />
			</Modal>
		</div>
	);
}

function BrandingTab() {
	const formik = useFormik<TBranding>({
		initialValues: {certificateSignatoryName: "", certificateSignatoryTitle: "", certificateOrganisationLine: ""},
		enableReinitialize: true,
		onSubmit: async (values) => {
			try {
				await axios.put("/api/v1/admin/certificates/branding", values);
				message.success("Certificate branding saved. New and re-opened certificates use it.");
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	useEffect(() => {
		axios
			.get("/api/v1/admin/certificates/branding")
			.then(({data}) => formik.resetForm({values: data.branding}))
			.catch((error) => message.error(getErrorMessage(error)));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<Card className="!rounded-xl" title="Signature Block">
				<form onSubmit={formik.handleSubmit} className="space-y-4">
					<div>
						<label className="block font-medium mb-1 text-gray-600">Signatory name</label>
						<Input name="certificateSignatoryName" maxLength={80} value={formik.values.certificateSignatoryName} onChange={formik.handleChange} />
					</div>
					<div>
						<label className="block font-medium mb-1 text-gray-600">Signatory title</label>
						<Input name="certificateSignatoryTitle" maxLength={80} value={formik.values.certificateSignatoryTitle} onChange={formik.handleChange} />
					</div>
					<div>
						<label className="block font-medium mb-1 text-gray-600">Organisation line</label>
						<Input name="certificateOrganisationLine" maxLength={80} value={formik.values.certificateOrganisationLine} onChange={formik.handleChange} />
					</div>
					<div className="flex justify-end">
						<Button type="primary" htmlType="submit" loading={formik.isSubmitting} disabled={!formik.dirty}>
							Save
						</Button>
					</div>
				</form>
			</Card>

			<Card className="!rounded-xl" title="Preview">
				<div className="text-center py-6 border border-dashed border-gray-200 rounded-xl">
					<div className="text-xs text-gray-400 mb-3">Bottom of every certificate</div>
					<div className="font-bold">{formik.values.certificateSignatoryName || "-"}</div>
					<div className="font-bold text-gray-600">{formik.values.certificateSignatoryTitle || "-"}</div>
					<div className="font-bold mt-1">{formik.values.certificateOrganisationLine || "-"}</div>
				</div>
			</Card>
		</div>
	);
}

const Page = () => {
	return (
		<div className="dashboard-page">
			<PageHeader title="Certificates & Branding" description={<>Every donation certificate issued by NGOs. Revoke one issued in error, and set the signature shown on all certificates.</>} />

			<Tabs
				items={[
					{key: "certificates", label: "Certificates", children: <CertificatesTab />},
					{key: "branding", label: "Branding", children: <BrandingTab />},
				]}
			/>
		</div>
	);
};

export default Page;
