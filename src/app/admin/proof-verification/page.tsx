"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import Link from "next/link";
import {Button, Image, Input, Modal, Segmented, Space, Table, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {CheckOutlined, CloseOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TReviewStatus = "PENDING" | "VERIFIED" | "REJECTED";

interface ProofRecord {
	id: string;
	fileUrl: string;
	uploadedAt: string;
	uploadedBy: {email: string; role: string | null} | null;
	reviewStatus: TReviewStatus;
	reviewNote: string | null;
	reviewedAt: string | null;
	request: {id: string; hospital: string | null; bloodGroup: string | null; units: number | null; feedback: string | null; requesterEmail: string; status: string; ngos: string[]; certificatesIssued: number};
}

const REVIEW_TAGS: Record<TReviewStatus, {label: string; color: string}> = {
	PENDING: {label: "Not reviewed", color: "gold"},
	VERIFIED: {label: "Verified", color: "success"},
	REJECTED: {label: "Rejected", color: "error"},
};

const Page = () => {
	const [loading, setLoading] = useState(false);
	const [proofs, setProofs] = useState<ProofRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [counts, setCounts] = useState<Partial<Record<TReviewStatus, number>>>({});
	const [page, setPage] = useState(1);
	const [reviewStatus, setReviewStatus] = useState<string>("PENDING");
	const [search, setSearch] = useState("");
	const [rejecting, setRejecting] = useState<ProofRecord | null>(null);
	const [rejectNote, setRejectNote] = useState("");
	const [savingId, setSavingId] = useState<string | null>(null);

	const fetchProofs = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/proofs", {params: {page, pageSize: 10, reviewStatus: reviewStatus === "ALL" ? undefined : reviewStatus, search: search || undefined}});
			setProofs(data?.data ?? []);
			setTotal(data?.pagination?.total ?? 0);
			setCounts(data?.counts ?? {});
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, reviewStatus, search]);

	useEffect(() => {
		void fetchProofs();
	}, [fetchProofs]);

	const review = async (record: ProofRecord, status: "VERIFIED" | "REJECTED", note?: string) => {
		try {
			setSavingId(record.id);
			await axios.patch(`/api/v1/admin/proofs/${record.id}`, {reviewStatus: status, reviewNote: note});
			message.success(status === "VERIFIED" ? "Proof verified" : "Proof rejected. The requester and NGO were notified.");
			setRejecting(null);
			setRejectNote("");
			void fetchProofs();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSavingId(null);
		}
	};

	const columns: ColumnsType<ProofRecord> = [
		{title: "Proof", dataIndex: "fileUrl", width: 100, render: (url: string) => <Image src={url} alt="Donation proof" width={72} height={72} className="object-cover rounded-lg" />},
		{
			title: "Request",
			key: "request",
			width: 240,
			render: (_, record) => (
				<div>
					<Link href={`/admin/blood-request-monitoring/${record.request.id}`} className="!text-red-600 font-medium">
						{record.request.id}
					</Link>
					<div className="text-xs text-gray-500">
						{record.request.hospital ?? "-"} · {record.request.bloodGroup} · {record.request.units ?? "-"} unit(s)
					</div>
					<div className="text-xs text-gray-500">NGO: {record.request.ngos.join(", ") || "-"}</div>
				</div>
			),
		},
		{
			title: "Uploaded",
			key: "uploaded",
			width: 220,
			render: (_, record) => (
				<div className="text-sm">
					<div>{dayjs(record.uploadedAt).format("DD MMM YYYY, hh:mm A")}</div>
					<div className="text-xs text-gray-500 truncate">
						{record.uploadedBy ? `${record.uploadedBy.email} (${record.uploadedBy.role === "ngo" ? "NGO" : "requester"})` : "-"}
					</div>
				</div>
			),
		},
		{title: "Feedback", key: "feedback", ellipsis: true, render: (_, record) => record.request.feedback || <span className="text-gray-400">-</span>},
		{
			title: "Review",
			key: "review",
			width: 230,
			render: (_, record) => (
				<div>
					<Tag color={REVIEW_TAGS[record.reviewStatus].color}>{REVIEW_TAGS[record.reviewStatus].label}</Tag>
					{record.reviewNote && <div className="text-xs text-gray-500 mt-1">{record.reviewNote}</div>}
					{record.reviewStatus === "REJECTED" && record.request.certificatesIssued > 0 && (
						<Link href={`/admin/certificates-branding?search=${record.request.id}`} className="text-xs !text-red-600 block mt-1">
							{record.request.certificatesIssued} certificate(s) issued - review
						</Link>
					)}
				</div>
			),
		},
		{
			title: "",
			key: "actions",
			width: 200,
			render: (_, record) => (
				<Space>
					{record.reviewStatus !== "VERIFIED" && (
						<Button size="small" type="primary" icon={<CheckOutlined />} loading={savingId === record.id} onClick={() => review(record, "VERIFIED")}>
							Verify
						</Button>
					)}
					{record.reviewStatus !== "REJECTED" && (
						<Button size="small" danger icon={<CloseOutlined />} disabled={savingId === record.id} onClick={() => setRejecting(record)}>
							Reject
						</Button>
					)}
				</Space>
			),
		},
	];

	return (
		<div style={{padding: 32, maxWidth: 1320, margin: "0 auto"}}>
			<div className="text-2xl font-semibold mb-5">Proof & verification control</div>
			<div className="text-sm leading-[22px] text-gray-600 mb-8">Requests close as soon as a donation proof is uploaded. Review those proofs here; rejecting one notifies the requester and the NGO.</div>

			<div className="flex flex-wrap gap-3 mb-6 items-center">
				<Segmented
					value={reviewStatus}
					onChange={(value) => {
						setPage(1);
						setReviewStatus(String(value));
					}}
					options={[
						...(Object.keys(REVIEW_TAGS) as TReviewStatus[]).map((status) => ({label: `${REVIEW_TAGS[status].label} (${counts[status] ?? 0})`, value: status})),
						{label: "All", value: "ALL"},
					]}
				/>
				<Input.Search
					placeholder="Request ID, hospital or requester email"
					allowClear
					onSearch={(value) => {
						setPage(1);
						setSearch(value.trim());
					}}
					className="!w-[300px]"
				/>
			</div>

			<Table
				rowKey="id"
				columns={columns}
				dataSource={proofs}
				loading={loading}
				scroll={{x: 1200}}
				locale={{emptyText: "No proofs here"}}
				pagination={{current: page, pageSize: 10, total, onChange: setPage, showTotal: (count) => `Total ${count} proofs`}}
			/>

			<Modal
				title={`Reject proof for ${rejecting?.request.id}?`}
				open={!!rejecting}
				okText="Reject proof"
				okButtonProps={{danger: true, disabled: !rejectNote.trim()}}
				confirmLoading={!!rejecting && savingId === rejecting.id}
				onOk={() => rejecting && review(rejecting, "REJECTED", rejectNote)}
				onCancel={() => {
					setRejecting(null);
					setRejectNote("");
				}}>
				<label className="block font-medium mb-1 text-gray-600">Why is it rejected? (sent to the requester and NGO)</label>
				<Input.TextArea rows={3} maxLength={500} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
			</Modal>
		</div>
	);
};

export default Page;
