import React, {useCallback, useEffect, useMemo, useState} from "react";
import {Alert, Avatar, Button, Checkbox, Input, Modal, Popconfirm, Spin, Switch, Tag, message} from "antd";
import {UserOutlined} from "@ant-design/icons";
import axios from "axios";
import dayjs from "dayjs";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {isOpenRequest} from "@/data/RequestStatus";
import Show from "./Show";

type DonorOption = {
	id: string;
	name: string | null;
	phone: string | null;
	bloodGroup: string | null;
	address: string | null;
	photo: string | null;
	hasEmail: boolean;
	matches: boolean;
	isAvailable: boolean;
	tooSoonUntil: string | null;
	askStatus: "ASKED" | "ACCEPTED" | "DECLINED" | null;
	confirmed: boolean;
};

type AssignDonorModalProps = {
	requestData?: {id?: string | number; patientName?: string; bloodGroup?: string; units?: number; requirementDate?: string} | null;
	isModalOpen: boolean;
	handleCancel: () => void;
	onChanged: () => void;
};

// Same rule as the server: only these are sent the "Can you donate?" email
const canAsk = (donor: DonorOption) => donor.matches && donor.isAvailable && !donor.tooSoonUntil && donor.hasEmail && !donor.confirmed && !donor.askStatus;

const DonorTag = ({donor}: {donor: DonorOption}) => {
	if (donor.confirmed) return <Tag color="green">Confirmed</Tag>;
	if (donor.askStatus === "ACCEPTED") return <Tag color="blue">Said yes</Tag>;
	if (donor.askStatus === "DECLINED") return <Tag>Can&apos;t donate</Tag>;
	if (donor.tooSoonUntil) return <Tag color="orange">Can donate from {dayjs(donor.tooSoonUntil).format("D MMM YYYY")}</Tag>;
	if (donor.askStatus === "ASKED") return <Tag color="gold">Asked, no answer yet</Tag>;
	if (!donor.isAvailable) return <Tag>Not available</Tag>;
	if (!donor.matches) return <Tag>Different blood group</Tag>;
	if (!donor.hasEmail) return <Tag>No email, please call</Tag>;
	return null;
};

// Find donors for a request: ask matching donors by email, see who said yes, confirm them
const AssignDonorModal: React.FC<AssignDonorModalProps> = ({requestData, isModalOpen, handleCancel, onChanged}) => {
	const requestId = requestData?.id;
	const [donors, setDonors] = useState<DonorOption[]>([]);
	const [status, setStatus] = useState<string | null>(null);
	const [selected, setSelected] = useState<string[]>([]);
	const [search, setSearch] = useState("");
	const [showAll, setShowAll] = useState(false);
	const [loading, setLoading] = useState(false);
	const [busy, setBusy] = useState<string | null>(null);
	const [sharePhone, setSharePhone] = useState(false);

	const fetchDonors = useCallback(async () => {
		if (!requestId) return;
		try {
			setLoading(true);
			const {data} = await axios.get<{donors: DonorOption[]; status: string | null}>(`/api/v1/ngo/requests/${requestId}/donors`);
			setDonors(data.donors);
			setStatus(data.status);
			setSelected(data.donors.filter(canAsk).map((donor) => donor.id));
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [requestId]);

	useEffect(() => {
		if (!isModalOpen) return;
		setDonors([]);
		setSearch("");
		setShowAll(false);
		setSharePhone(false);
		fetchDonors();
	}, [isModalOpen, fetchDonors]);

	const run = async (key: string, action: () => Promise<unknown>, success: string) => {
		try {
			setBusy(key);
			await action();
			message.success(success);
			onChanged();
			await fetchDonors();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setBusy(null);
		}
	};

	const ask = () => run("ask", () => axios.post(`/api/v1/ngo/requests/${requestId}/ask-donors`, {donorIds: selected}), `Email sent to ${selected.length} donor${selected.length === 1 ? "" : "s"}`);
	const confirm = (donor: DonorOption) => run(donor.id, () => axios.post("/api/v1/ngo/assign-donors", {requestId, donorIds: [donor.id], sharePhone}), `${donor.name ?? "Donor"} is confirmed. The family has been told.`);
	const remove = (donor: DonorOption) => run(donor.id, () => axios.delete("/api/v1/ngo/assign-donors", {data: {requestId, donorId: donor.id}}), `${donor.name ?? "Donor"} was removed`);

	const open = isOpenRequest(status);
	const visible = useMemo(() => {
		const term = search.trim().toLowerCase();
		return donors.filter((donor) => (showAll || donor.matches || donor.confirmed || donor.askStatus) && (!term || `${donor.name} ${donor.phone} ${donor.address}`.toLowerCase().includes(term)));
	}, [donors, search, showAll]);

	return (
		<Modal title={`Find Donors for ${requestId ?? ""}`} open={isModalOpen} onCancel={handleCancel} footer={null} width={760}>
			<div className="rounded-xl bg-red-50 px-4 py-3 my-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
				<span>
					<span className="text-gray-500">Patient:</span> <strong>{requestData?.patientName}</strong>
				</span>
				<span>
					<span className="text-gray-500">Needs:</span>{" "}
					<strong>
						{requestData?.bloodGroup}, {requestData?.units} unit{requestData?.units === 1 ? "" : "s"}
					</strong>
				</span>
				<span>
					<span className="text-gray-500">By:</span> <strong>{requestData?.requirementDate ? dayjs(requestData.requirementDate).format("D MMM, h:mm A") : "-"}</strong>
				</span>
			</div>

			<p className="text-sm text-gray-600 mb-4">Ask your donors by email. They answer with one tap. Call the ones who say yes, then confirm them, and the family gets their details.</p>

			<div className="flex flex-wrap items-center gap-3 mb-4">
				<Input placeholder="Search donor" allowClear value={search} onChange={(event) => setSearch(event.target.value)} className="!w-full sm:!w-56" />
				<label className="flex items-center gap-2 text-sm text-gray-600">
					<Switch size="small" checked={showAll} onChange={setShowAll} /> Show other blood groups
				</label>
				<Button type="primary" className="!w-full sm:!w-auto sm:!ml-auto" disabled={!open || !selected.length} loading={busy === "ask"} onClick={ask}>
					{selected.length ? `Ask ${selected.length} Donor${selected.length === 1 ? "" : "s"} by Email` : "Ask Donors by Email"}
				</Button>
			</div>

			<Show IF={open}>
				<Checkbox className="!mb-4" checked={sharePhone} onChange={(event) => setSharePhone(event.target.checked)}>
					Share our phone number on WhatsApp with the family and the donors I confirm, so they can call us
				</Checkbox>
			</Show>
			<Show IF={!loading && !!status && !open}>
				<Alert type="info" showIcon className="!mb-4" message="This request is no longer open." />
			</Show>
			<Show IF={loading && !donors.length}>
				<div className="py-10 text-center">
					<Spin />
				</div>
			</Show>
			<Show IF={!loading && !visible.length}>
				<div className="py-8 text-center text-gray-500">{donors.length ? "None of your donors match this blood group." : "You have no approved donors yet. Add donors, or share your donor sign-up link."}</div>
			</Show>

			<div className="divide-y divide-gray-100 max-h-[50vh] overflow-y-auto">
				{visible.map((donor) => (
					<div key={donor.id} className="flex flex-wrap items-center gap-3 py-3">
						<Checkbox aria-label={`Ask ${donor.name ?? "donor"}`} disabled={!open || !canAsk(donor)} checked={selected.includes(donor.id)} onChange={(event) => setSelected((prev) => (event.target.checked ? [...prev, donor.id] : prev.filter((id) => id !== donor.id)))} />
						<Avatar size={36} icon={<UserOutlined />} src={donor.photo} />
						<div className="flex-1 min-w-[150px]">
							<div className="font-medium text-gray-900">
								{donor.name} <span className="text-red-600 font-semibold">{donor.bloodGroup}</span>
							</div>
							<Show IF={!!donor.phone}>
								<a href={`tel:${donor.phone}`} className="text-xs">
									{donor.phone}
								</a>
							</Show>
						</div>
						<div className="flex items-center gap-1 ml-auto">
							<DonorTag donor={donor} />
							<Show IF={open && donor.confirmed}>
								<Popconfirm title="Remove this donor?" description="They will be told not to come." okText="Remove" overlayStyle={{maxWidth: 320}} onConfirm={() => remove(donor)}>
									<Button size="small" loading={busy === donor.id}>
										Remove
									</Button>
								</Popconfirm>
							</Show>
							<Show IF={open && !donor.confirmed && !donor.tooSoonUntil}>
								<Popconfirm
									title={`Confirm ${donor.name ?? "this donor"}?`}
									description={donor.matches ? "Only confirm after speaking to them. The family will see their name and phone number." : "Their blood group doesn't match this request. Confirm only if the hospital has agreed."}
									okText="Confirm"
									overlayStyle={{maxWidth: 320}}
									onConfirm={() => confirm(donor)}>
									<Button size="small" type={donor.askStatus === "ACCEPTED" ? "primary" : "default"} loading={busy === donor.id}>
										Confirm
									</Button>
								</Popconfirm>
							</Show>
						</div>
					</div>
				))}
			</div>
		</Modal>
	);
};

export default AssignDonorModal;
