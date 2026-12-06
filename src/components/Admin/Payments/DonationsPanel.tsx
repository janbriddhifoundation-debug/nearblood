"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import type {Dayjs} from "dayjs";
import {Button, DatePicker, Input, Modal, Select, Tag, Tooltip, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {BankOutlined, ClockCircleOutlined, HeartOutlined, RollbackOutlined, WalletOutlined} from "@ant-design/icons";
import StatCard from "@/components/StatCard";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import ResponsiveTable from "@/components/ResponsiveTable";

type TStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";

interface DonationRecord {
	id: string;
	receiptNumber: string;
	requestId: string;
	payerName: string | null;
	payerEmail: string | null;
	amountPaise: number;
	processingFeePaise: number;
	totalPaise: number;
	platformFeePaise: number;
	ngoAmountPaise: number;
	gatewayFeePaise: number | null;
	gateway: "RAZORPAY" | "CCAVENUE";
	gatewayPaymentId: string | null;
	status: TStatus;
	failureReason: string | null;
	paidAt: string | null;
	createdAt: string;
	refundReference: string | null;
	Organisation: {id: string; name: string | null};
	Payout: {utr: string; paidOn: string} | null;
}

type TTotals = {donationCount: number; collectedPaise: number; platformFeePaise: number; processingChargesPaise: number; gatewayFeesPaise: number; ngoEarnedPaise: number; paidOutPaise: number; duePaise: number; refundedCount: number};

const STATUS_TAGS: Record<TStatus, {label: string; color: string}> = {
	PENDING: {label: "Pending", color: "processing"},
	SUCCESS: {label: "Paid", color: "green"},
	FAILED: {label: "Failed", color: "default"},
	REFUNDED: {label: "Refunded", color: "gold"},
};

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

const DonationsPanel = () => {
	const [loading, setLoading] = useState(false);
	const [donations, setDonations] = useState<DonationRecord[]>([]);
	const [totals, setTotals] = useState<TTotals | null>(null);
	const [organisations, setOrganisations] = useState<{id: string; name: string | null}[]>([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [filters, setFilters] = useState<{status?: string; gateway?: string; organisationId?: string; search?: string; from?: string; to?: string}>({});
	const [refunding, setRefunding] = useState<DonationRecord | null>(null);
	const [refundReason, setRefundReason] = useState("");
	const [manualReference, setManualReference] = useState("");
	const [saving, setSaving] = useState(false);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/payments/donations", {params: {page, ...filters}});
			setDonations(data.data ?? []);
			setTotals(data.totals ?? null);
			setOrganisations(data.organisations ?? []);
			setTotal(data.pagination?.total ?? 0);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page, filters]);

	useEffect(() => {
		void load();
	}, [load]);

	const updateFilter = (patch: Partial<typeof filters>) => {
		setPage(1);
		setFilters((prev) => ({...prev, ...patch}));
	};

	const refund = async () => {
		if (!refunding) return;
		try {
			setSaving(true);
			await axios.post(`/api/v1/admin/payments/donations/${refunding.id}/refund`, {reason: refundReason, manualReference: manualReference || undefined});
			message.success("Refund recorded");
			setRefunding(null);
			setRefundReason("");
			setManualReference("");
			void load();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const columns: ColumnsType<DonationRecord> = [
		{title: "Date", key: "date", width: 110, render: (_, row) => dayjs(row.paidAt ?? row.createdAt).format("DD MMM YY")},
		{
			title: "Receipt / payer",
			key: "payer",
			width: 220,
			render: (_, row) => (
				<div className="text-sm">
					<div className="font-medium">{row.receiptNumber}</div>
					<div className="text-xs text-gray-500 truncate">{row.payerEmail ?? row.payerName}</div>
				</div>
			),
		},
		{title: "NGO", key: "ngo", width: 170, ellipsis: true, render: (_, row) => row.Organisation.name},
		{title: "Paid", dataIndex: "totalPaise", width: 105, render: rupees},
		{title: "Donation", dataIndex: "amountPaise", width: 105, render: rupees},
		{title: "Platform", dataIndex: "platformFeePaise", width: 100, render: rupees},
		{title: "NGO Share", dataIndex: "ngoAmountPaise", width: 105, render: rupees},
		{
			title: "Gateway",
			key: "gateway",
			width: 120,
			render: (_, row) => (
				<Tooltip title={row.gatewayPaymentId ?? undefined}>
					<span>{row.gateway === "RAZORPAY" ? "Razorpay" : "CCAvenue"}</span>
					{row.gatewayFeePaise != null && <div className="text-xs text-gray-500">fee {rupees(row.gatewayFeePaise)}</div>}
				</Tooltip>
			),
		},
		{
			title: "Status",
			key: "status",
			width: 170,
			render: (_, row) => (
				<div>
					<Tag color={STATUS_TAGS[row.status].color}>{STATUS_TAGS[row.status].label}</Tag>
					{row.Payout && <div className="text-xs text-gray-500">Paid out · {row.Payout.utr}</div>}
					{row.status === "FAILED" && row.failureReason && <div className="text-xs text-gray-500">{row.failureReason}</div>}
				</div>
			),
		},
		{
			title: "",
			key: "actions",
			width: 100,
			render: (_, row) =>
				row.status === "SUCCESS" && !row.Payout ? (
					<Button size="small" icon={<RollbackOutlined />} onClick={() => setRefunding(row)}>
						Refund
					</Button>
				) : null,
		},
	];

	return (
		<div>
			<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
				<StatCard icon={<HeartOutlined />} title="Collected" value={rupees(totals?.collectedPaise ?? 0)} hint={`${totals?.donationCount ?? 0} donations · ${rupees(totals?.processingChargesPaise ?? 0)} processing charges`} />
				<StatCard icon={<WalletOutlined />} title="Platform Earnings" value={rupees(totals?.platformFeePaise ?? 0)} hint={totals?.gatewayFeesPaise ? `Gateway fees recorded: ${rupees(totals.gatewayFeesPaise)}` : undefined} />
				<StatCard icon={<BankOutlined />} title="Paid to NGOs" value={rupees(totals?.paidOutPaise ?? 0)} />
				<StatCard icon={<ClockCircleOutlined />} title="Owed to NGOs" value={rupees(totals?.duePaise ?? 0)} hint={totals?.refundedCount ? `${totals.refundedCount} refunded` : undefined} />
			</div>

			<div className="flex flex-wrap gap-3 mb-6">
				<Input.Search placeholder="Receipt, request, email or payment ID" allowClear onSearch={(value) => updateFilter({search: value.trim() || undefined})} className="!w-[300px]" />
				<Select placeholder="Status" allowClear className="w-[130px]" onChange={(value) => updateFilter({status: value})} options={(Object.keys(STATUS_TAGS) as TStatus[]).map((value) => ({value, label: STATUS_TAGS[value].label}))} />
				<Select
					placeholder="Gateway"
					allowClear
					className="w-[140px]"
					onChange={(value) => updateFilter({gateway: value})}
					options={[
						{value: "RAZORPAY", label: "Razorpay"},
						{value: "CCAVENUE", label: "CCAvenue"},
					]}
				/>
				<Select placeholder="NGO" allowClear showSearch optionFilterProp="label" className="w-[220px]" onChange={(value) => updateFilter({organisationId: value})} options={organisations.map((organisation) => ({value: organisation.id, label: organisation.name ?? organisation.id}))} />
				<DatePicker.RangePicker
					onChange={(dates) => {
						const range = dates as [Dayjs | null, Dayjs | null] | null;
						updateFilter({from: range?.[0]?.format("YYYY-MM-DD"), to: range?.[1]?.format("YYYY-MM-DD")});
					}}
				/>
			</div>

			<ResponsiveTable rowKey="id" columns={columns} dataSource={donations} loading={loading} scroll={{x: 1350}} locale={{emptyText: "No donations yet"}} pagination={{current: page, pageSize: 10, total, onChange: setPage, showTotal: (count) => `Total ${count}`}} />

			<Modal
				title={`Refund ${refunding ? rupees(refunding.totalPaise) : ""} to ${refunding?.payerEmail ?? "the payer"}?`}
				open={!!refunding}
				okText={refunding?.gateway === "RAZORPAY" ? "Refund via Razorpay" : "Record refund"}
				okButtonProps={{danger: true, disabled: refundReason.trim().length < 5 || (refunding?.gateway === "CCAVENUE" && !manualReference.trim())}}
				confirmLoading={saving}
				onOk={refund}
				onCancel={() => {
					setRefunding(null);
					setRefundReason("");
					setManualReference("");
				}}>
				<div className="space-y-3">
					{refunding?.gateway === "CCAVENUE" ? (
						<>
							<p className="text-gray-600">Refund this order in the CCAvenue dashboard first (order {refunding.receiptNumber}), then enter its refund reference.</p>
							<Input placeholder="CCAvenue refund reference" value={manualReference} onChange={(e) => setManualReference(e.target.value)} />
						</>
					) : (
						<p className="text-gray-600">The full amount is refunded through Razorpay. It reaches the payer in 5-7 working days.</p>
					)}
					<Input.TextArea rows={3} maxLength={300} placeholder="Reason (kept in the logs)" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
				</div>
			</Modal>
		</div>
	);
};

export default DonationsPanel;
