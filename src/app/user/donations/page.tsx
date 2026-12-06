"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import Link from "next/link";
import {Card, Tag, message} from "antd";
import {getErrorMessage} from "@/utils/getErrorMessage";
import ResponsiveTable from "@/components/ResponsiveTable";

type TDonationRow = {
	id: string;
	receiptNumber: string;
	requestId: string;
	amountPaise: number;
	totalPaise: number;
	status: "SUCCESS" | "REFUNDED" | "FAILED";
	paidAt: string | null;
	createdAt: string;
	Organisation: {name: string | null};
};

const STATUS_TAGS = {SUCCESS: {label: "Paid", color: "green"}, REFUNDED: {label: "Refunded", color: "gold"}, FAILED: {label: "Not Completed", color: "default"}} as const;

const Page = () => {
	const [loading, setLoading] = useState(true);
	const [donations, setDonations] = useState<TDonationRow[]>([]);

	useEffect(() => {
		axios
			.get("/api/v1/user/donations")
			.then(({data}) => setDonations(data.data ?? []))
			.catch((error) => message.error(getErrorMessage(error)))
			.finally(() => setLoading(false));
	}, []);

	return (
		<div className="p-4 md:p-8 max-w-[1100px] mx-auto">
			<div className="text-2xl font-semibold mb-2">My donations</div>
			<div className="text-sm text-gray-600 mb-8">Thank-you donations you made to NGOs that fulfilled your requests.</div>

			<Card className="!rounded-xl">
				<ResponsiveTable
					rowKey="id"
					loading={loading}
					dataSource={donations}
					scroll={{x: 700}}
					locale={{emptyText: "No donations yet"}}
					columns={[
						{title: "Date", key: "date", width: 130, render: (_, row) => dayjs(row.paidAt ?? row.createdAt).format("DD MMM YYYY")},
						{title: "NGO", key: "ngo", render: (_, row) => row.Organisation.name},
						{title: "Request", dataIndex: "requestId", width: 150},
						{title: "Paid", dataIndex: "totalPaise", width: 120, render: (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {maximumFractionDigits: 2})}`},
						{title: "Status", dataIndex: "status", width: 130, render: (status: TDonationRow["status"]) => <Tag color={STATUS_TAGS[status].color}>{STATUS_TAGS[status].label}</Tag>},
						{
							title: "",
							key: "receipt",
							width: 110,
							render: (_, row) => (
								<Link href={`/user/donations/${row.id}`} className="!text-red-600">
									{row.status === "FAILED" ? "Details" : "Receipt"}
								</Link>
							),
						},
					]}
				/>
			</Card>
		</div>
	);
};

export default Page;
