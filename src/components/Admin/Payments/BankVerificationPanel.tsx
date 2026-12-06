"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Alert, Button, Input, Modal, Segmented, Space, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {CheckOutlined, CloseOutlined, EyeOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";
import DocumentPreview from "@/components/DocumentPreview";
import ResponsiveTable from "@/components/ResponsiveTable";

type TStatus = "PENDING" | "VERIFIED" | "REJECTED";

interface BankAccountRecord {
	id: string;
	accountHolderName: string;
	accountNumberLast4: string;
	ifsc: string;
	bankName: string;
	branchName: string | null;
	upiId: string | null;
	pan: string;
	reg80GNumber: string | null;
	status: TStatus;
	reviewNote: string | null;
	updatedAt: string;
	chequeUrl: string;
	Organisation: {id: string; name: string | null; regNo: string | null};
}

const STATUS_TAGS: Record<TStatus, {label: string; color: string}> = {
	PENDING: {label: "To Verify", color: "gold"},
	VERIFIED: {label: "Verified", color: "green"},
	REJECTED: {label: "Rejected", color: "red"},
};

// Admin queue for NGO payout bank accounts. Check the name/number against the cancelled cheque before verifying.
const BankVerificationPanel = () => {
	const [loading, setLoading] = useState(false);
	const [accounts, setAccounts] = useState<BankAccountRecord[]>([]);
	const [counts, setCounts] = useState<Partial<Record<TStatus, number>>>({});
	const [withoutBank, setWithoutBank] = useState(0);
	const [status, setStatus] = useState<string>("PENDING");
	const [revealed, setRevealed] = useState<Record<string, string>>({});
	const [rejecting, setRejecting] = useState<BankAccountRecord | null>(null);
	const [rejectNote, setRejectNote] = useState("");
	const [savingId, setSavingId] = useState<string | null>(null);

	const fetchAccounts = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/bank-accounts", {params: {status: status === "ALL" ? undefined : status}});
			setAccounts(data?.data ?? []);
			setCounts(data?.counts ?? {});
			setWithoutBank(data?.approvedNgosWithoutBank ?? 0);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [status]);

	useEffect(() => {
		void fetchAccounts();
	}, [fetchAccounts]);

	const reveal = async (record: BankAccountRecord) => {
		try {
			const {data} = await axios.get(`/api/v1/admin/bank-accounts/${record.id}`);
			setRevealed((prev) => ({...prev, [record.id]: data.accountNumber}));
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const review = async (record: BankAccountRecord, nextStatus: "VERIFIED" | "REJECTED", reviewNote?: string) => {
		try {
			setSavingId(record.id);
			await axios.patch(`/api/v1/admin/bank-accounts/${record.id}`, {status: nextStatus, reviewNote});
			message.success(nextStatus === "VERIFIED" ? "Bank details verified" : "Sent back to the NGO");
			setRejecting(null);
			setRejectNote("");
			void fetchAccounts();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSavingId(null);
		}
	};

	const columns: ColumnsType<BankAccountRecord> = [
		{title: "NGO", key: "ngo", width: 200, render: (_, record) => <div className="font-medium">{record.Organisation.name}</div>},
		{
			title: "Account",
			key: "account",
			width: 280,
			render: (_, record) => (
				<div className="text-sm">
					<div>{record.accountHolderName}</div>
					<div className="flex items-center gap-2 text-gray-600">
						<span className="font-mono">{revealed[record.id] ?? `•••• ${record.accountNumberLast4}`}</span>
						{!revealed[record.id] && <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => reveal(record)} className="!p-0" aria-label="Show Full Account Number" />}
					</div>
					<div className="text-xs text-gray-500">
						{record.ifsc} · {record.bankName}
						{record.branchName ? `, ${record.branchName}` : ""}
					</div>
				</div>
			),
		},
		{title: "PAN / 80G", key: "pan", width: 170, render: (_, record) => <div className="text-xs"><div>{record.pan}</div><div className="text-gray-500">{record.reg80GNumber ?? "No 80G"}</div></div>},
		{title: "Cheque", key: "cheque", width: 90, render: (_, record) => <DocumentPreview url={record.chequeUrl} alt="Cancelled cheque" compact />},
		{
			title: "Status",
			key: "status",
			width: 180,
			render: (_, record) => (
				<div>
					<Tag color={STATUS_TAGS[record.status].color}>{STATUS_TAGS[record.status].label}</Tag>
					<div className="text-xs text-gray-500 mt-1">{dayjs(record.updatedAt).format("DD MMM YYYY")}</div>
					{record.reviewNote && <div className="text-xs text-gray-500">{record.reviewNote}</div>}
				</div>
			),
		},
		{
			title: "",
			key: "actions",
			width: 200,
			render: (_, record) => (
				<Space>
					{record.status !== "VERIFIED" && (
						<Button size="small" type="primary" icon={<CheckOutlined />} loading={savingId === record.id} onClick={() => review(record, "VERIFIED")}>
							Verify
						</Button>
					)}
					{record.status !== "REJECTED" && (
						<Button size="small" danger icon={<CloseOutlined />} disabled={savingId === record.id} onClick={() => setRejecting(record)}>
							Reject
						</Button>
					)}
				</Space>
			),
		},
	];

	return (
		<div>
			{withoutBank > 0 && <Alert className="!mb-4" type="info" showIcon message={`${withoutBank} approved NGO(s) haven't added bank details yet, so they can't receive donations.`} />}
			<Segmented
				className="!mb-4"
				value={status}
				onChange={(value) => setStatus(String(value))}
				options={[...(Object.keys(STATUS_TAGS) as TStatus[]).map((key) => ({label: `${STATUS_TAGS[key].label} (${counts[key] ?? 0})`, value: key})), {label: "All", value: "ALL"}]}
			/>
			<ResponsiveTable rowKey="id" columns={columns} dataSource={accounts} loading={loading} scroll={{x: 1100}} pagination={false} locale={{emptyText: "Nothing here"}} />

			<Modal
				title={`Send ${rejecting?.Organisation.name}'s bank details back?`}
				open={!!rejecting}
				okText="Reject"
				okButtonProps={{danger: true, disabled: !rejectNote.trim()}}
				confirmLoading={!!rejecting && savingId === rejecting.id}
				onOk={() => rejecting && review(rejecting, "REJECTED", rejectNote)}
				onCancel={() => {
					setRejecting(null);
					setRejectNote("");
				}}>
				<label className="block font-medium mb-1 text-gray-600">What should they fix? (sent to the NGO)</label>
				<Input.TextArea rows={3} maxLength={500} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
			</Modal>
		</div>
	);
};

export default BankVerificationPanel;
