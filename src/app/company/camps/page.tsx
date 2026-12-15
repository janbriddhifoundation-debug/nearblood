"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Card, Empty, Tag} from "antd";
import PageHeader from "@/components/PageHeader";
import CompanyEnquiryForm from "@/components/Company/CompanyEnquiryForm";
import {enquiryKindLabel} from "@/data/Company";

type TEnquiry = {id: string; kind: string; status: "NEW" | "CONTACTED" | "CLOSED"; city: string | null; message: string | null; createdAt: string};

const STATUS = {NEW: {color: "gold", label: "Sent"}, CONTACTED: {color: "blue", label: "In Discussion"}, CLOSED: {color: "default", label: "Closed"}};

const STEPS = [
	"Tell us the office, a few possible dates and roughly how many employees may donate.",
	"We connect you with a verified NGO or blood bank near the office that runs the camp (doctors, beds, collection).",
	"You book a room, share the date with staff and give donors time off to donate.",
	"Donors get certificates with your logo, and donations show on your dashboard.",
];

// Request a blood donation camp at the office
const Page = () => {
	const [enquiries, setEnquiries] = useState<TEnquiry[]>([]);

	const load = useCallback(() => {
		axios
			.get("/api/v1/company/enquiries")
			.then(({data}) => setEnquiries(data.data))
			.catch(() => setEnquiries([]));
	}, []);

	useEffect(load, [load]);

	return (
		<div className="dashboard-page">
			<PageHeader title="Office Blood Donation Camps" description="A camp at your office is the easiest way for employees to donate together. Many first-time donors start here." />
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
				<Card className="!rounded-xl" title="How It Works">
					<ol className="m-0 pl-5 space-y-2 text-sm text-gray-700">
						{STEPS.map((step) => (
							<li key={step}>{step}</li>
						))}
					</ol>
				</Card>
				<Card className="!rounded-xl" title="Request a Camp">
					<CompanyEnquiryForm kinds={["CAMP"]} defaultKind="CAMP" messagePlaceholder="Office address, preferred dates, expected number of donors" onSent={load} />
				</Card>
			</div>

			<Card className="!rounded-xl" title="Your Requests">
				{enquiries.length === 0 ? (
					<Empty description="No requests yet" />
				) : (
					<ul className="m-0 p-0 list-none divide-y divide-gray-100">
						{enquiries.map((enquiry) => (
							<li key={enquiry.id} className="py-3 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
								<div className="flex-1 min-w-0">
									<div className="font-medium">
										{enquiryKindLabel(enquiry.kind)}
										{enquiry.city ? ` · ${enquiry.city}` : ""}
									</div>
									{enquiry.message && <p className="text-sm text-gray-600 m-0 whitespace-pre-line">{enquiry.message}</p>}
								</div>
								<div className="flex items-center gap-2 shrink-0">
									<span className="text-xs text-gray-500">{dayjs(enquiry.createdAt).format("DD MMM YYYY")}</span>
									<Tag color={STATUS[enquiry.status].color}>{STATUS[enquiry.status].label}</Tag>
								</div>
							</li>
						))}
					</ul>
				)}
			</Card>
		</div>
	);
};

export default Page;
