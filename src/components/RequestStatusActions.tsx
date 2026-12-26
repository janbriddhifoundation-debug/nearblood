"use client";

import React, {useState} from "react";
import {Alert, Button, DatePicker, Modal, TimePicker, message} from "antd";
import axios from "axios";
import dayjs, {Dayjs} from "dayjs";
import Link from "next/link";
import Show from "@/components/Show";
import {getErrorMessage} from "@/utils/getErrorMessage";

type RequestStatusActionsProps = {
	requestId: string;
	status?: string;
	requirementDate?: string | Date | null;
	proofRejected?: boolean;
	onChanged: () => void;
};

// What the requester can do with a request that isn't fulfilled: new date, found elsewhere, close, upload proof
const RequestStatusActions: React.FC<RequestStatusActionsProps> = ({requestId, status, requirementDate, proofRejected, onChanged}) => {
	const [dateOpen, setDateOpen] = useState(false);
	const [closeOpen, setCloseOpen] = useState(false);
	// Two fields: one combined picker is wider than a phone
	const [day, setDay] = useState<Dayjs | null>(null);
	const [time, setTime] = useState<Dayjs | null>(null);
	const openDate = () => {
		// Still in the future (closed by mistake): keep it
		if (!day && requirementDate && dayjs(requirementDate).isAfter(dayjs())) {
			setDay(dayjs(requirementDate));
			setTime(dayjs(requirementDate));
		}
		setDateOpen(true);
	};
	const newDate = day && time ? day.hour(time.hour()).minute(time.minute()).second(0) : null;
	const [busy, setBusy] = useState(false);

	const save = async (body: Record<string, unknown>, success: string) => {
		try {
			setBusy(true);
			await axios.post(`/api/v1/user/requests/${requestId}/status`, body);
			message.success(success);
			setDateOpen(false);
			setCloseOpen(false);
			onChanged();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setBusy(false);
		}
	};

	const overdue = status === "REQUEST_SENT" && !!requirementDate && dayjs(requirementDate).isBefore(dayjs());
	const expired = status === "REQUEST_EXPIRED";
	const newDateButton = (
		<Button type="primary" onClick={openDate}>
			Choose a New Date
		</Button>
	);

	return (
		<>
			<Show IF={overdue}>
				<Alert
					type="warning"
					showIcon
					className="!mb-6"
					message="Do you still need blood?"
					description={
						<div>
							<p className="mb-3">The time you needed blood by has passed and no donor is confirmed yet. If you don&apos;t answer, this request closes.</p>
							<div className="flex flex-wrap gap-2">
								{newDateButton}
								<Button loading={busy} onClick={() => save({action: "close", reason: "found_elsewhere"}, "Glad you found blood. The request is closed.")}>
									Found Blood Elsewhere
								</Button>
								<Button loading={busy} onClick={() => save({action: "close", reason: "not_needed"}, "The request is closed.")}>
									No Longer Needed
								</Button>
							</div>
						</div>
					}
				/>
			</Show>
			<Show IF={expired}>
				<Alert
					type="info"
					showIcon
					className="!mb-6"
					message="Closed: no donor found in time"
					description={
						<div>
							<p className="mb-3">We&apos;re sorry. If you still need blood, choose a new date and we&apos;ll send your request again. Please also ask the hospital&apos;s blood bank.</p>
							{newDateButton}
						</div>
					}
				/>
			</Show>
			<Show IF={status === "REQUEST_CANCELLED"}>
				<Alert
					type="info"
					showIcon
					className="!mb-6"
					message="This request is closed"
					description={
						<div>
							<p className="mb-3">NGOs have stopped looking for a donor. Closed by mistake, or still need blood? Choose when you need it and we&apos;ll send your request again.</p>
							<Button type="primary" onClick={openDate}>
								Reopen This Request
							</Button>
						</div>
					}
				/>
			</Show>
			<Show IF={status === "DONORS_ASSIGNED" || !!proofRejected}>
				<Alert
					type={proofRejected ? "warning" : "success"}
					showIcon
					className="!mb-6"
					message={proofRejected ? "Please upload a new donation proof" : "A donor is confirmed"}
					description={
						<div>
							<p className="mb-3">{proofRejected ? "The proof you uploaded wasn't accepted. A clear photo of the blood bank slip works best." : "The donor's details are below. After the donation, upload a photo of the blood bank slip."}</p>
							<Link href={`/user/upload-proof?request=${requestId}`}>
								<Button type="primary">Upload Proof</Button>
							</Link>
						</div>
					}
				/>
			</Show>
			<Show IF={(status === "REQUEST_SENT" && !overdue) || status === "DONORS_ASSIGNED"}>
				<div className="mb-6 text-sm text-gray-600">
					Don&apos;t need blood any more?{" "}
					<Button type="link" className="!p-0 !h-auto" onClick={() => setCloseOpen(true)}>
						Close this request
					</Button>
				</div>
			</Show>

			<Modal title="When do you need blood?" open={dateOpen} onCancel={() => setDateOpen(false)} okText="Send Request Again" okButtonProps={{disabled: !newDate, loading: busy}} onOk={() => newDate && save({action: "new_date", requirementDate: newDate.toISOString()}, "Your request was sent again")}>
				<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
					<DatePicker className="!w-full" size="large" format="D MMM YYYY" value={day} onChange={setDay} disabledDate={(date) => date.isBefore(dayjs().startOf("day"))} placeholder="Date" />
					<TimePicker className="!w-full" size="large" format="h:mm A" use12Hours minuteStep={15} needConfirm={false} value={time} onChange={setTime} placeholder="Time" />
				</div>
			</Modal>
			<Modal title="Close this request?" open={closeOpen} onCancel={() => setCloseOpen(false)} footer={null}>
				<p className="text-gray-600 mb-4">{status === "DONORS_ASSIGNED" ? "Your confirmed donor will be told not to come." : "NGOs will stop looking for a donor."}</p>
				<div className="flex flex-wrap gap-2">
					<Button type="primary" loading={busy} onClick={() => save({action: "close", reason: "found_elsewhere"}, "Glad you found blood. The request is closed.")}>
						Found Blood Elsewhere
					</Button>
					<Button loading={busy} onClick={() => save({action: "close", reason: "not_needed"}, "The request is closed.")}>
						No Longer Needed
					</Button>
				</div>
			</Modal>
		</>
	);
};

export default RequestStatusActions;
