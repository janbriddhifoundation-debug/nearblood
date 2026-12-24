import React from "react";
import {Button, Tag} from "antd";
import type {ColumnsType} from "antd/es/table";
import dayjs from "dayjs";
import Show from "./Show";
import ResponsiveTable from "@/components/ResponsiveTable";
import UrgencyTag from "@/components/UrgencyTag";
import {getRequestStatus, isOpenRequest} from "@/data/RequestStatus";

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
	sentToYou?: boolean;
	askedCount?: number;
	saidYesCount?: number;
	donors?: Record<string, unknown>[];
	[key: string]: unknown;
};

type NgoRequestsTableProps = {
	loading: boolean;
	requests: Request[];
	onViewDetailsClick: (request: Request) => void;
	onAssignDonorClick: (request: Request) => void;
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
					<Show IF={!!record.sentToYou}>
						<Tag color="purple" className="!m-0">
							Sent to you
						</Tag>
					</Show>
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
				const status = getRequestStatus(record.lastActivity);
				const open = isOpenRequest(record.lastActivity);
				return (
					<div>
						<Tag color={status.color} className="!m-0">
							{status.label}
						</Tag>
						<Show IF={open && !!record.askedCount}>
							<div className="mt-1 text-xs text-gray-500 whitespace-nowrap">{record.saidYesCount ? <strong className="text-blue-600">{record.saidYesCount} said yes, please confirm</strong> : `${record.askedCount} asked`}</div>
						</Show>
					</div>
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
					<Show IF={isOpenRequest(record.lastActivity)}>
						<Button size="small" type="primary" onClick={() => onAssignDonorClick(record)}>
							Find Donors
						</Button>
					</Show>
				</div>
			),
		},
	];

	return <ResponsiveTable<Request> columns={columns} dataSource={dataSource} pagination={false} loading={loading} />;
};

export default NgoRequestsTable;
