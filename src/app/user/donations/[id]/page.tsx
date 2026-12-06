"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import Image from "next/image";
import Link from "next/link";
import {useParams} from "next/navigation";
import {Button, Card, Result, Spin, message} from "antd";
import {PrinterOutlined, ReloadOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TReceipt = {
	id: string;
	receiptNumber: string;
	requestId: string;
	payerName: string | null;
	payerEmail: string | null;
	message: string | null;
	amountPaise: number;
	processingFeePaise: number;
	totalPaise: number;
	gatewayLabel: string;
	gatewayPaymentId: string | null;
	status: "CREATED" | "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
	failureReason: string | null;
	paidAt: string | null;
	refundedAt: string | null;
	organisation: {name: string | null; address: string | null; pan: string | null; reg80GNumber: string | null};
};

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

function ReceiptRow({label, value}: {label: React.ReactNode; value: React.ReactNode}) {
	return (
		<div className="flex justify-between gap-4 py-2 border-b border-gray-100 text-sm">
			<span className="text-gray-500">{label}</span>
			<span className="text-gray-900 text-right">{value}</span>
		</div>
	);
}

const Page = () => {
	const {id} = useParams<{id: string}>();
	const [loading, setLoading] = useState(true);
	const [receipt, setReceipt] = useState<TReceipt | null>(null);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get(`/api/v1/user/donations/${id}`);
			setReceipt(data.donation);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [id]);

	useEffect(() => {
		void load();
	}, [load]);

	if (loading) {
		return (
			<div className="h-[70vh] flex items-center justify-center">
				<Spin size="large" />
			</div>
		);
	}

	if (!receipt) return <Result status="404" title="Donation Not Found" />;

	if (receipt.status === "FAILED") {
		return (
			<Result
				status="error"
				title="Payment Not Completed"
				subTitle={`${receipt.failureReason ?? "The payment didn't go through."} No money was taken; if your bank shows a debit, it's reversed automatically within 5-7 working days.`}
				extra={
					<Link href={`/user/request/${receipt.requestId}/donate`}>
						<Button type="primary">Try Again</Button>
					</Link>
				}
			/>
		);
	}

	if (receipt.status === "CREATED" || receipt.status === "PENDING") {
		return (
			<Result
				status="info"
				title="Confirming Your Payment"
				subTitle="This usually takes a few seconds. If money was taken, this page will show your receipt once the bank confirms."
				extra={
					<Button icon={<ReloadOutlined />} onClick={load}>
						Check Again
					</Button>
				}
			/>
		);
	}

	return (
		<div className="py-8 px-4 bg-gray-50 min-h-full">
			<div className="max-w-xl mx-auto">
				<Card className="!rounded-xl !shadow-sm print:!shadow-none" id="receipt">
					<div className="flex items-start justify-between gap-4 mb-6">
						<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[150px] h-auto" />
						<div className="text-right">
							<div className="text-xs text-gray-500">Payment receipt</div>
							<div className="font-semibold">{receipt.receiptNumber}</div>
						</div>
					</div>

					{receipt.status === "REFUNDED" ? (
						<div className="rounded-lg bg-amber-50 text-amber-800 text-sm p-3 mb-4">This donation was refunded{receipt.refundedAt ? ` on ${dayjs(receipt.refundedAt).format("DD MMM YYYY")}` : ""}.</div>
					) : (
						<div className="rounded-lg bg-green-50 text-green-800 text-sm p-3 mb-4">Thank you, {receipt.payerName ?? "friend"}. Your donation to {receipt.organisation.name} was received.</div>
					)}

					<ReceiptRow label="Date" value={receipt.paidAt ? dayjs(receipt.paidAt).format("DD MMM YYYY, hh:mm A") : "-"} />
					<ReceiptRow label="Donated To" value={receipt.organisation.name} />
					<ReceiptRow label="For Blood Request" value={receipt.requestId} />
					<ReceiptRow label="Donation" value={rupees(receipt.amountPaise)} />
					<ReceiptRow label="Payment Processing Charge" value={rupees(receipt.processingFeePaise)} />
					<ReceiptRow label={<span className="font-semibold text-gray-900">Total paid</span>} value={<span className="font-semibold">{rupees(receipt.totalPaise)}</span>} />
					<ReceiptRow label="Paid Via" value={receipt.gatewayLabel} />
					<ReceiptRow label="Payment Reference" value={<span className="font-mono text-xs">{receipt.gatewayPaymentId ?? "-"}</span>} />
					{receipt.message && <ReceiptRow label="Your Message" value={`"${receipt.message}"`} />}

					<p className="text-xs text-gray-500 mt-4">
						This is a payment receipt from NearBlood, not a tax receipt.
						{receipt.organisation.reg80GNumber ? ` ${receipt.organisation.name} is registered under section 80G (${receipt.organisation.reg80GNumber}); contact them for an 80G receipt.` : ""}
					</p>
				</Card>

				<div className="flex justify-center gap-3 mt-6 print:hidden">
					<Button icon={<PrinterOutlined />} onClick={() => window.print()}>
						Print / save as PDF
					</Button>
					<Link href="/user/donations">
						<Button>All Donations</Button>
					</Link>
				</div>
			</div>
		</div>
	);
};

export default Page;
