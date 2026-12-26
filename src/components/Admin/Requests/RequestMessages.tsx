import React from "react";
import dayjs from "dayjs";
import {Button, Tag} from "antd";
import type {ColumnsType} from "antd/es/table";
import ResponsiveTable from "@/components/ResponsiveTable";
import type {TMessageAudience, TRequestMessageCell, TRequestMessageRow} from "@/data/RequestMessages";

const STATUS: Record<TRequestMessageCell["status"], {label: string; color: string}> = {
	SENT: {label: "Sent", color: "blue"},
	DELIVERED: {label: "Delivered", color: "green"},
	READ: {label: "Read", color: "green"},
	UNREAD: {label: "Not read yet", color: "gold"},
	FAILED: {label: "Failed", color: "red"},
	SKIPPED: {label: "Not sent", color: "default"},
};
const AUDIENCE: Record<TMessageAudience, string> = {requester: "Family", ngo: "NGO", donor: "Donor", team: "Our team"};

type RequestMessagesProps = {rows: TRequestMessageRow[]; canManage: boolean; busy: boolean; onResend: (messageId: string) => void};

// Who was told what, with the website alert, email and WhatsApp side by side
const RequestMessages: React.FC<RequestMessagesProps> = ({rows, canManage, busy, onResend}) => {
	const cell = (value: TRequestMessageCell | null) =>
		value ? (
			<div>
				<Tag color={STATUS[value.status].color} className="!m-0">
					{STATUS[value.status].label}
					{value.count > 1 ? ` (${value.count})` : ""}
				</Tag>
				{value.error && <div className="text-xs text-gray-500 mt-1 break-words">{value.error}</div>}
				{canManage && value.canResend && value.messageId && (
					<Button type="link" size="small" className="!p-0" disabled={busy} onClick={() => onResend(value.messageId!)}>
						Send Again
					</Button>
				)}
			</div>
		) : (
			<span className="text-gray-400">-</span>
		);

	const columns: ColumnsType<TRequestMessageRow> = [
		{
			title: "Who",
			key: "who",
			render: (_, row) => (
				<div>
					<div className="font-medium">{row.recipient}</div>
					{row.audience !== "team" && <div className="text-xs text-gray-500">{AUDIENCE[row.audience]}</div>}
				</div>
			),
		},
		{
			title: "Message",
			key: "message",
			render: (_, row) => (
				<div>
					<div>{row.topic}</div>
					<div className="text-xs text-gray-500">{dayjs(row.at).format("D MMM, h:mm A")}</div>
				</div>
			),
		},
		{title: "Website", key: "website", render: (_, row) => cell(row.website)},
		{title: "Email", key: "email", render: (_, row) => cell(row.email)},
		{title: "WhatsApp", key: "whatsapp", render: (_, row) => cell(row.whatsapp)},
	];

	return <ResponsiveTable rowKey="key" size="small" columns={columns} dataSource={rows} pagination={rows.length > 15 ? {pageSize: 15, showSizeChanger: false} : false} locale={{emptyText: "No messages recorded"}} />;
};

export default RequestMessages;
