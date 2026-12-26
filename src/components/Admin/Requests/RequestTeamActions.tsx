import React, {useState} from "react";
import dayjs, {Dayjs} from "dayjs";
import {Button, DatePicker, Input, Modal, Select, TimePicker} from "antd";
import Show from "@/components/Show";
import {ADMIN_CLOSE_REASONS, CLOSE_REASONS} from "@/data/RequestEvents";
import {isOpenRequest} from "@/data/RequestStatus";
import type {IAdminRequestDetails} from "@/types/adminRequestTypes";
import type {TRequestAction} from "@/validationSchema/requestMonitorSchema";

type RequestTeamActionsProps = {request: IAdminRequestDetails["request"]; staff: IAdminRequestDetails["staff"]; canManage: boolean; busy: boolean; act: (body: TRequestAction, success: string) => Promise<boolean>};

// Notes, follow-up, and closing or reopening for the family
const RequestTeamActions: React.FC<RequestTeamActionsProps> = ({request, staff, canManage, busy, act}) => {
	const [note, setNote] = useState("");
	const [open, setOpen] = useState<"date" | "close" | null>(null);
	const [day, setDay] = useState<Dayjs | null>(null);
	const [time, setTime] = useState<Dayjs | null>(null);
	const [reason, setReason] = useState<(typeof ADMIN_CLOSE_REASONS)[number]>();
	const [closeNote, setCloseNote] = useState("");

	const newDate = day && time ? day.hour(time.hour()).minute(time.minute()).second(0) : null;
	const waiting = request.status === "REQUEST_SENT";
	const finished = request.status === "REQUEST_EXPIRED" || request.status === "REQUEST_CANCELLED";

	const openDate = () => {
		const current = request.requirementDate && dayjs(request.requirementDate).isAfter(dayjs()) ? dayjs(request.requirementDate) : null;
		setDay(current);
		setTime(current);
		setOpen("date");
	};

	return (
		<div className="space-y-5">
			<div>
				<div className="text-sm font-medium mb-2">Who is following this up</div>
				<Select className="!w-full" allowClear placeholder="Nobody yet" disabled={busy} value={request.AssignedTo?.id} onChange={(value) => act({action: "assign", userId: value ?? null}, value ? "Assigned" : "No longer assigned")} options={staff.map((member) => ({value: member.id, label: member.name}))} />
			</div>

			<div>
				<div className="text-sm font-medium mb-2">Add a note</div>
				<Input.TextArea rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Called the family, they still need blood" aria-label="Note" />
				<Button
					className="!mt-2"
					disabled={note.trim().length < 2 || busy}
					onClick={async () => {
						if (await act({action: "note", note: note.trim()}, "Note saved")) setNote("");
					}}
				>
					Save Note
				</Button>
			</div>

			<Show IF={canManage && (waiting || finished || isOpenRequest(request.status))}>
				<div>
					<div className="text-sm font-medium mb-2">For the family</div>
					<div className="flex flex-wrap gap-2">
						<Show IF={waiting || finished}>
							<Button type={finished ? "primary" : "default"} disabled={busy} onClick={openDate}>
								{finished ? "Reopen Request" : "Change Date"}
							</Button>
						</Show>
						<Show IF={isOpenRequest(request.status)}>
							<Button danger disabled={busy} onClick={() => setOpen("close")}>
								Close Request
							</Button>
						</Show>
					</div>
				</div>
			</Show>

			<Modal
				title={finished ? "Reopen this request?" : "Change the date?"}
				open={open === "date"}
				onCancel={() => setOpen(null)}
				okText="Send Request Again"
				okButtonProps={{disabled: !newDate, loading: busy}}
				onOk={async () => {
					if (newDate && (await act({action: "new_date", requirementDate: newDate.toISOString()}, "The request was sent again"))) setOpen(null);
				}}
			>
				<p className="text-gray-600 mb-3">When does the family need blood? NGOs are alerted again, and donors have to be asked again.</p>
				<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
					<DatePicker className="!w-full" size="large" format="D MMM YYYY" value={day} onChange={setDay} disabledDate={(date) => date.isBefore(dayjs().startOf("day"))} placeholder="Date" />
					<TimePicker className="!w-full" size="large" format="h:mm A" use12Hours minuteStep={15} needConfirm={false} value={time} onChange={setTime} placeholder="Time" />
				</div>
			</Modal>
			<Modal
				title="Close this request?"
				open={open === "close"}
				onCancel={() => setOpen(null)}
				okText="Close Request"
				okButtonProps={{disabled: !reason, loading: busy, danger: true}}
				onOk={async () => {
					if (reason && (await act({action: "close", reason, note: closeNote.trim() || undefined}, "The request is closed"))) setOpen(null);
				}}
			>
				<p className="text-gray-600 mb-3">The family, the NGOs and any confirmed donors are told. The family can reopen it.</p>
				<Select className="!w-full !mb-3" placeholder="Reason" value={reason} onChange={setReason} options={ADMIN_CLOSE_REASONS.map((value) => ({value, label: CLOSE_REASONS[value]}))} />
				<Input.TextArea rows={2} maxLength={1000} value={closeNote} onChange={(event) => setCloseNote(event.target.value)} placeholder="Note for our team (optional)" aria-label="Note for our team" />
			</Modal>
		</div>
	);
};

export default RequestTeamActions;
