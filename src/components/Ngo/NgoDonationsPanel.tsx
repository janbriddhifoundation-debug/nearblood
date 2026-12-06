"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Card, Tag, message} from "antd";
import {BankOutlined, ClockCircleOutlined, HeartOutlined, WalletOutlined} from "@ant-design/icons";
import StatCard from "@/components/StatCard";
import {getErrorMessage} from "@/utils/getErrorMessage";
import ResponsiveTable from "@/components/ResponsiveTable";

type TDonation = {
	id: string;
	receiptNumber: string;
	requestId: string;
	payerName: string | null;
	message: string | null;
	amountPaise: number;
	platformFeePaise: number;
	ngoAmountPaise: number;
	status: "SUCCESS" | "REFUNDED";
	paidAt: string | null;
	Payout: {utr: string; paidOn: string} | null;
};

type TPayout = {id: string; amountPaise: number; utr: string; paidOn: string; note: string | null; donationCount: number};
type TTotals = {donationCount: number; donatedPaise: number; platformFeePaise: number; ngoEarnedPaise: number; paidOutPaise: number; duePaise: number};

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

// NGO view of donations received and payouts. view="payouts" shows the payout history instead of the donation list.
const NgoDonationsPanel = ({view}: {view: "donations" | "payouts"}) => {
	const [loading, setLoading] = useState(true);
	const [donations, setDonations] = useState<TDonation[]>([]);
	const [payouts, setPayouts] = useState<TPayout[]>([]);
	const [totals, setTotals] = useState<TTotals | null>(null);
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/ngo/donations", {params: {page}});
			setDonations(data.data ?? []);
			setPayouts(data.payouts ?? []);
			setTotals(data.totals ?? null);
			setTotal(data.pagination?.total ?? 0);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [page]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<div>
			<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
				<StatCard icon={<HeartOutlined />} title="Donations Received" value={totals?.donationCount ?? 0} hint={totals ? `${rupees(totals.donatedPaise)} donated by requesters` : undefined} />
				<StatCard icon={<WalletOutlined />} title="Your Share" value={rupees(totals?.ngoEarnedPaise ?? 0)} hint={totals ? `After ${rupees(totals.platformFeePaise)} platform fee` : undefined} />
				<StatCard icon={<BankOutlined />} title="Paid to Your Bank" value={rupees(totals?.paidOutPaise ?? 0)} />
				<StatCard icon={<ClockCircleOutlined />} title="Next Payout" value={rupees(totals?.duePaise ?? 0)} hint="Paid weekly or monthly to your verified account" />
			</div>

			{view === "donations" ? (
				<Card className="!rounded-xl">
					<ResponsiveTable
						rowKey="id"
						loading={loading}
						dataSource={donations}
						scroll={{x: 950}}
						locale={{emptyText: "No donations yet. Requesters can thank you after you fulfil their request."}}
						pagination={{current: page, pageSize: 10, total, onChange: setPage}}
						columns={[
							{title: "Date", dataIndex: "paidAt", width: 120, render: (value: string | null) => (value ? dayjs(value).format("DD MMM YYYY") : "-")},
							{
								title: "From",
								key: "from",
								render: (_, row) => (
									<div>
										<div>{row.payerName ?? "A requester"}</div>
										{row.message && <div className="text-xs text-gray-500 italic">&quot;{row.message}&quot;</div>}
									</div>
								),
							},
							{title: "Request", dataIndex: "requestId", width: 150},
							{title: "Donated", dataIndex: "amountPaise", width: 110, render: rupees},
							{title: "Platform Fee", dataIndex: "platformFeePaise", width: 110, render: rupees},
							{title: "Your Share", dataIndex: "ngoAmountPaise", width: 110, render: (value: number) => <span className="font-semibold">{rupees(value)}</span>},
							{
								title: "Status",
								key: "status",
								width: 170,
								render: (_, row) =>
									row.status === "REFUNDED" ? (
										<Tag color="gold">Refunded</Tag>
									) : row.Payout ? (
										<Tag color="green">Paid · UTR {row.Payout.utr}</Tag>
									) : (
										<Tag color="processing">In Next Payout</Tag>
									),
							},
						]}
					/>
				</Card>
			) : (
				<Card className="!rounded-xl">
					<ResponsiveTable
						rowKey="id"
						loading={loading}
						dataSource={payouts}
						pagination={false}
						scroll={{x: 600}}
						locale={{emptyText: "No payouts yet"}}
						columns={[
							{title: "Paid On", dataIndex: "paidOn", width: 130, render: (value: string) => dayjs(value).format("DD MMM YYYY")},
							{title: "Amount", dataIndex: "amountPaise", width: 140, render: (value: number) => <span className="font-semibold">{rupees(value)}</span>},
							{title: "Bank Reference (UTR)", dataIndex: "utr"},
							{title: "Donations", dataIndex: "donationCount", width: 110},
							{title: "Note", dataIndex: "note", render: (value: string | null) => value ?? "-"},
						]}
					/>
				</Card>
			)}
		</div>
	);
};

export default NgoDonationsPanel;
