"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Alert, Button, Card, DatePicker, Descriptions, Input, Modal, Tag, message} from "antd";
import {SendOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import ResponsiveTable from "@/components/ResponsiveTable";

type TBalance = {
	organisationId: string;
	duePaise: number;
	donationCount: number;
	oldestPaidAt: string | null;
	organisation: {
		id: string;
		name: string | null;
		BankAccount: {id: string; status: "PENDING" | "VERIFIED" | "REJECTED"; accountHolderName: string; accountNumberLast4: string; ifsc: string; bankName: string; upiId: string | null} | null;
	} | null;
};

type TPayout = {id: string; amountPaise: number; utr: string; paidOn: string; note: string | null; createdAt: string; donationCount: number; Organisation: {name: string | null}};

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

// Who NearBlood owes, and recording the bank transfers made to them
const PayoutsPanel = () => {
	const [loading, setLoading] = useState(false);
	const [balances, setBalances] = useState<TBalance[]>([]);
	const [payouts, setPayouts] = useState<TPayout[]>([]);
	const [paying, setPaying] = useState<TBalance | null>(null);
	const [accountNumber, setAccountNumber] = useState<string | null>(null);
	const [form, setForm] = useState({utr: "", paidOn: dayjs().format("YYYY-MM-DD"), note: ""});
	const [saving, setSaving] = useState(false);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/payments/payouts");
			setBalances(data.balances ?? []);
			setPayouts(data.payouts ?? []);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const openPayout = async (balance: TBalance) => {
		setPaying(balance);
		setAccountNumber(null);
		setForm({utr: "", paidOn: dayjs().format("YYYY-MM-DD"), note: ""});
		const bankAccountId = balance.organisation?.BankAccount?.id;
		if (bankAccountId) {
			try {
				const {data} = await axios.get(`/api/v1/admin/bank-accounts/${bankAccountId}`);
				setAccountNumber(data.accountNumber);
			} catch (error) {
				message.error(getErrorMessage(error));
			}
		}
	};

	const recordPayout = async () => {
		if (!paying) return;
		try {
			setSaving(true);
			await axios.post("/api/v1/admin/payments/payouts", {organisationId: paying.organisationId, utr: form.utr, paidOn: form.paidOn, note: form.note || undefined, expectedAmountPaise: paying.duePaise});
			message.success("Payout recorded. The NGO has been notified.");
			setPaying(null);
			void load();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const bank = paying?.organisation?.BankAccount;

	return (
		<div className="space-y-6">
			<Card className="!rounded-xl" title="Owed to NGOs">
				<ResponsiveTable
					rowKey="organisationId"
					loading={loading}
					dataSource={balances}
					pagination={false}
					scroll={{x: 800}}
					locale={{emptyText: "Nothing owed right now"}}
					columns={[
						{title: "NGO", key: "ngo", render: (_, row) => row.organisation?.name ?? row.organisationId},
						{title: "Owed", dataIndex: "duePaise", width: 140, render: (value: number) => <span className="font-semibold">{rupees(value)}</span>},
						{title: "Donations", dataIndex: "donationCount", width: 100},
						{title: "Oldest Unpaid", dataIndex: "oldestPaidAt", width: 140, render: (value: string | null) => (value ? dayjs(value).format("DD MMM YYYY") : "-")},
						{
							title: "Bank",
							key: "bank",
							width: 160,
							render: (_, row) => (row.organisation?.BankAccount?.status === "VERIFIED" ? <Tag color="green">Verified ••••{row.organisation.BankAccount.accountNumberLast4}</Tag> : <Tag color="gold">Not Verified</Tag>),
						},
						{
							title: "",
							key: "pay",
							width: 150,
							render: (_, row) => (
								<Button size="small" type="primary" icon={<SendOutlined />} disabled={row.organisation?.BankAccount?.status !== "VERIFIED"} onClick={() => openPayout(row)}>
									Record Payout
								</Button>
							),
						},
					]}
				/>
			</Card>

			<Card className="!rounded-xl" title="Payout History">
				<ResponsiveTable
					rowKey="id"
					loading={loading}
					dataSource={payouts}
					pagination={{pageSize: 10}}
					scroll={{x: 800}}
					locale={{emptyText: "No payouts yet"}}
					columns={[
						{title: "Paid On", dataIndex: "paidOn", width: 120, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
						{title: "NGO", key: "ngo", render: (_, row) => row.Organisation.name},
						{title: "Amount", dataIndex: "amountPaise", width: 130, render: rupees},
						{title: "UTR", dataIndex: "utr", width: 180},
						{title: "Donations", dataIndex: "donationCount", width: 100},
						{title: "Note", dataIndex: "note", render: (value: string | null) => value ?? "-"},
					]}
				/>
			</Card>

			<Modal title={`Pay ${paying ? rupees(paying.duePaise) : ""} to ${paying?.organisation?.name ?? ""}`} open={!!paying} okText="Record Payout" confirmLoading={saving} okButtonProps={{disabled: form.utr.trim().length < 6}} onOk={recordPayout} onCancel={() => setPaying(null)}>
				<div className="space-y-4">
					<Alert type="info" showIcon message="1. Send the money from NearBlood's bank account (NEFT/IMPS/RTGS). 2. Enter the bank's transfer reference (UTR) here." />
					{bank && (
						<Descriptions column={1} size="small" bordered>
							<Descriptions.Item label="Account Holder">{bank.accountHolderName}</Descriptions.Item>
							<Descriptions.Item label="Account Number">
								<span className="font-mono">{accountNumber ?? "Loading..."}</span>
							</Descriptions.Item>
							<Descriptions.Item label="IFSC">{bank.ifsc}</Descriptions.Item>
							<Descriptions.Item label="Bank">{bank.bankName}</Descriptions.Item>
							{bank.upiId && <Descriptions.Item label="UPI">{bank.upiId}</Descriptions.Item>}
						</Descriptions>
					)}
					<div className="grid grid-cols-2 gap-3">
						<div>
							<label className="block font-medium mb-1 text-gray-600">UTR / reference</label>
							<Input value={form.utr} onChange={(e) => setForm((prev) => ({...prev, utr: e.target.value}))} />
						</div>
						<div>
							<label className="block font-medium mb-1 text-gray-600">Sent on</label>
							<DatePicker className="w-full" value={dayjs(form.paidOn)} disabledDate={(date) => date.isAfter(dayjs(), "day")} onChange={(date) => setForm((prev) => ({...prev, paidOn: (date ?? dayjs()).format("YYYY-MM-DD")}))} />
						</div>
					</div>
					<Input.TextArea rows={2} maxLength={300} placeholder="Note (optional)" value={form.note} onChange={(e) => setForm((prev) => ({...prev, note: e.target.value}))} />
				</div>
			</Modal>
		</div>
	);
};

export default PayoutsPanel;
