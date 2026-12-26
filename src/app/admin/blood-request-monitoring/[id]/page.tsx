"use client";

import React, {useCallback, useEffect, useState} from "react";
import {useParams} from "next/navigation";
import Link from "next/link";
import axios from "axios";
import dayjs from "dayjs";
import {Alert, Button, Card, Result, Skeleton, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {LeftOutlined} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import ResponsiveTable from "@/components/ResponsiveTable";
import Show from "@/components/Show";
import UrgencyTag from "@/components/UrgencyTag";
import RequestHistory from "@/components/Admin/Requests/RequestHistory";
import RequestMessages from "@/components/Admin/Requests/RequestMessages";
import RequestNgos from "@/components/Admin/Requests/RequestNgos";
import RequestTeamActions from "@/components/Admin/Requests/RequestTeamActions";
import {accountLabel} from "@/data/PhoneLogin";
import {ATTENTION_LABELS, closeReasonLabel} from "@/data/RequestEvents";
import {getRequestStatus, isOpenRequest} from "@/data/RequestStatus";
import {useUserStore} from "@/stores/useUserStore";
import type {IAdminRequestDetails, IAdminRequestDonor} from "@/types/adminRequestTypes";
import {hasAdminPermission} from "@/utils/adminPermissions";
import {getErrorMessage} from "@/utils/getErrorMessage";
import type {TRequestAction} from "@/validationSchema/requestMonitorSchema";

const Fact = ({label, children}: {label: string; children: React.ReactNode}) => (
	<div className="min-w-0">
		<div className="text-xs text-gray-500">{label}</div>
		<div className="text-sm text-ink break-words">{children || "-"}</div>
	</div>
);

const ANSWERS = {ASKED: {label: "No answer yet", color: "gold"}, ACCEPTED: {label: "Said yes", color: "green"}, DECLINED: {label: "Said no", color: "default"}} as const;

const donorColumns: ColumnsType<IAdminRequestDonor> = [
	{
		title: "Donor",
		key: "donor",
		render: (_, donor) => (
			<div>
				<div className="font-medium">
					{donor.name ?? "-"} ({donor.bloodGroup ?? "-"})
				</div>
				<div className="text-xs text-gray-500">{donor.phone ?? "No phone"}</div>
			</div>
		),
	},
	{title: "NGO", dataIndex: "ngo", render: (value: string | null) => value ?? "-"},
	{title: "Answer", key: "answer", render: (_, donor) => (donor.askStatus ? <Tag color={ANSWERS[donor.askStatus].color}>{ANSWERS[donor.askStatus].label}</Tag> : "Not asked by email")},
	{title: "Confirmed", key: "confirmed", render: (_, donor) => (donor.confirmed ? <Tag color="blue">Yes</Tag> : "No")},
	{title: "Gave Blood", key: "donated", render: (_, donor) => (donor.donated === null ? "Not said yet" : donor.donated ? "Yes" : "No")},
	{
		title: "Certificate",
		key: "certificate",
		render: (_, donor) =>
			donor.certificateNumber ? (
				<Link href={`/view-certificate/${donor.certificateNumber}`} target="_blank" className="!text-brand">
					{donor.certificateNumber}
				</Link>
			) : (
				"-"
			),
	},
];

// One request from start to finish: details, history, who was told, NGOs, donors and what our team can do
export default function BloodRequestDetailsPage() {
	const {id} = useParams<{id: string}>();
	const user = useUserStore((state) => state.user);
	const [data, setData] = useState<IAdminRequestDetails | null>(null);
	const [problem, setProblem] = useState("");
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);

	const fetchDetails = useCallback(async () => {
		try {
			setLoading(true);
			const {data: response} = await axios.get(`/api/v1/admin/blood-request-monitoring/${id}`);
			setData(response.data);
			setProblem("");
		} catch (error) {
			setProblem(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [id]);

	useEffect(() => {
		void fetchDetails();
	}, [fetchDetails]);

	const act = async (body: TRequestAction, success: string) => {
		try {
			setBusy(true);
			await axios.post(`/api/v1/admin/blood-request-monitoring/${id}/actions`, body);
			message.success(success);
			await fetchDetails();
			return true;
		} catch (error) {
			message.error(getErrorMessage(error));
			return false;
		} finally {
			setBusy(false);
		}
	};

	if (!data) return <div className="dashboard-page">{problem ? <Result status="warning" title={problem} extra={<Button onClick={fetchDetails}>Try Again</Button>} /> : <Skeleton active paragraph={{rows: 12}} />}</div>;

	const {request, attention} = data;
	const status = getRequestStatus(request.status);
	const canManage = hasAdminPermission(user, "requests_manage");

	return (
		<div className="dashboard-page">
			<Link href="/admin/blood-request-monitoring" className="inline-flex items-center gap-2 text-sm !text-gray-600 mb-3">
				<LeftOutlined /> All blood requests
			</Link>
			<PageHeader
				title={request.id}
				description={`${request.bloodGroup ?? "-"}, ${request.units ?? "-"} unit${request.units === 1 ? "" : "s"} at ${request.hospital ?? "a hospital"}, sent ${dayjs(request.createdAt).format("D MMM YYYY, h:mm A")}`}
				actions={
					<>
						<Tag color={status.color} className="!m-0 !px-3 !py-1 !text-sm">
							{status.label}
						</Tag>
						<Button onClick={fetchDetails} loading={loading}>
							Refresh
						</Button>
					</>
				}
			/>

			<Show IF={!!attention.length}>
				<Alert type="error" showIcon className="!mb-6" message={`Needs attention: ${attention.map((key) => ATTENTION_LABELS[key].toLowerCase()).join("; ")}`} description={attention.includes("quickCancel") ? "Please call the family to check. Adding a note takes it off the list." : undefined} />
			</Show>

			<div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
				<div className="xl:col-span-2 flex flex-col gap-6 min-w-0">
					<Card title="Request" className="!rounded-xl">
						<div className="grid grid-cols-2 md:grid-cols-3 gap-4">
							<Fact label="Patient">{[request.patientName, request.age, request.gender].filter(Boolean).join(", ")}</Fact>
							<Fact label="Reason">{request.reason}</Fact>
							<Fact label="How urgent">
								<UrgencyTag urgency={request.urgency} />
							</Fact>
							<Fact label="Needed by">{request.requirementDate ? dayjs(request.requirementDate).format("ddd D MMM YYYY, h:mm A") : ""}</Fact>
							<Fact label="Asked by">{[request.user.name, request.relWRequester].filter(Boolean).join(", ")}</Fact>
							<Fact label="Phone">{request.contact ? <a href={`tel:${request.contact}`}>{request.contact}</a> : ""}</Fact>
							<Fact label="Account">{accountLabel(request.user.email)}</Fact>
							<Fact label="Area">{request.locationName}</Fact>
							<Fact label="Patient address">{request.patientAddress}</Fact>
							<Show IF={!!request.Organisation}>
								<Fact label="Sent only to">{request.Organisation?.name}</Fact>
							</Show>
							<Show IF={request.status === "REQUEST_CANCELLED"}>
								<Fact label="Why it was closed">{closeReasonLabel(request.closeReason)}</Fact>
							</Show>
							<Show IF={!!request.notes}>
								<Fact label="Family's notes">{request.notes}</Fact>
							</Show>
						</div>
					</Card>

					<Card title="NGOs" className="!rounded-xl">
						<RequestNgos ngos={data.ngos} directNgoId={request.Organisation?.id} canAct={canManage && isOpenRequest(request.status)} busy={busy} onSend={(organisationId) => act({action: "send_to_ngo", organisationId}, "Sent to the NGO")} onRemind={(organisationId) => act({action: "remind_ngo", organisationId}, "Reminder sent")} />
					</Card>

					<Card title="Donors" className="!rounded-xl">
						<ResponsiveTable rowKey="id" size="small" columns={donorColumns} dataSource={data.donors} pagination={false} locale={{emptyText: "No donor has been asked yet"}} />
					</Card>

					<Card title="Who Was Told" className="!rounded-xl">
						<RequestMessages rows={data.messages} canManage={canManage} busy={busy} onResend={(messageId) => act({action: "resend", messageId}, "Sent again")} />
					</Card>
				</div>

				<div className="flex flex-col gap-6 min-w-0">
					<Card title="Our Team" className="!rounded-xl">
						<RequestTeamActions request={request} staff={data.staff} canManage={canManage} busy={busy} act={act} />
					</Card>
					<Card title="History" className="!rounded-xl">
						<RequestHistory events={data.events} />
					</Card>
				</div>
			</div>
		</div>
	);
}
