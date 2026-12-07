import React from "react";
import {Button, Tag} from "antd";
import type {ColumnsType} from "antd/es/table";
import dayjs from "dayjs";
import Show from "./Show";
import ResponsiveTable from "@/components/ResponsiveTable";
import UrgencyTag from "@/components/UrgencyTag";

type Request = {
	key?: React.Key;
	photo?: string | null;
	patientName?: string;
	bloodGroup?: string;
	createdAt?: string;
	contact?: string;
	locationName?: string;
	lastActivity?: string;
	urgency?: string;
	donors?: Record<string, unknown>[];
	[key: string]: unknown;
};

type NgoRequestsTableProps = {
	loading: boolean;
	requests: Request[];
	onViewDetailsClick: (request: Request) => void;
	onAssignDonorClick: (request: Request) => void;
};

const STATUS: Record<string, {color: string; text: string}> = {
	REQUEST_SENT: {color: "volcano", text: "Request Sent"},
	DONORS_ASSIGNED: {color: "blue", text: "Donors Assigned"},
	DONATION_PROOF_SUBMITTED: {color: "gold", text: "Proof Submitted"},
	REQUEST_CLOSED: {color: "green", text: "Request Closed"},
};

const NgoRequestsTable: React.FC<NgoRequestsTableProps> = ({loading, requests, onViewDetailsClick, onAssignDonorClick}) => {
	const dataSource = requests.map((item, i) => ({...item, key: i}));

	const columns: ColumnsType<Request> = [
		{title: "Date", dataIndex: "createdAt", render: (createdAt: string) => <span className="whitespace-nowrap">{dayjs(createdAt).format("D MMM YYYY")}</span>},
		{
			title: "Patient",
			dataIndex: "patientName",
			render: (patientName: string, record: Request) => (
				<div>
					<div className="font-medium text-gray-900">{patientName}</div>
					{record.contact && (
						<a href={`tel:${record.contact}`} className="text-xs whitespace-nowrap">
							{record.contact}
						</a>
					)}
				</div>
			),
		},
		{title: "Blood Group", dataIndex: "bloodGroup", render: (bloodGroup: string) => <Tag color="red" className="!m-0 !font-semibold">{bloodGroup}</Tag>},
		{title: "How Urgent", dataIndex: "urgency", render: (urgency: string) => <UrgencyTag urgency={urgency} />},
		{title: "Location", dataIndex: "locationName", render: (locationName: string) => <div className="min-w-[160px] max-w-[240px] whitespace-normal text-gray-600">{locationName}</div>},
		{
			title: "Status",
			render: (_: unknown, record: Request) => {
				const status = STATUS[record.lastActivity ?? ""] ?? {color: "default", text: "Unknown"};
				return (
					<Tag color={status.color} className="!m-0">
						{status.text}
					</Tag>
				);
			},
		},
		{
			title: "Action",
			key: "action",
			render: (_: unknown, record: Request) => (
				<div className="flex flex-wrap gap-2 justify-end md:justify-start">
					<Button size="small" onClick={() => onViewDetailsClick(record)}>
						View Details
					</Button>
					<Show IF={record.lastActivity === "REQUEST_SENT"}>
						<Button size="small" type="primary" onClick={() => onAssignDonorClick(record)}>
							Assign Donor
						</Button>
					</Show>
				</div>
			),
		},
	];

	return <ResponsiveTable<Request> columns={columns} dataSource={dataSource} pagination={false} loading={loading} />;
};

export default NgoRequestsTable;
