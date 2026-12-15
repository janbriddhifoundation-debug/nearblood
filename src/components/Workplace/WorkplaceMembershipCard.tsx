"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {App, Button, Card, Checkbox, Input, Popconfirm, Select} from "antd";
import {getErrorMessage} from "@/utils/getErrorMessage";
import showValidationErrors from "@/utils/showValidationErrors";
import {possessive} from "@/data/Company";

type TMembership = {
	officeId: string | null;
	department: string | null;
	shareName: boolean;
	shareBloodGroup: boolean;
	workEmail: string | null;
	joinedAt: string;
	companyName: string;
	companyLogoUrl: string | null;
	offices: {id: string; locationName: string}[];
};

// Donor profile: the workplace programme the person joined, what the company may see, and leaving it
const WorkplaceMembershipCard = () => {
	const {message} = App.useApp();
	const [membership, setMembership] = useState<TMembership | null>(null);
	const [draft, setDraft] = useState<Pick<TMembership, "officeId" | "department" | "shareName" | "shareBloodGroup"> | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		axios
			.get("/api/v1/workplace/me")
			.then(({data}) => {
				setMembership(data.membership);
				if (data.membership) setDraft(data.membership);
			})
			.catch(() => setMembership(null));
	}, []);

	if (!membership || !draft) return null;

	const save = async () => {
		try {
			setSaving(true);
			const {data} = await axios.put("/api/v1/workplace/me", {officeId: draft.officeId ?? "", department: draft.department ?? "", shareName: draft.shareName, shareBloodGroup: draft.shareName && draft.shareBloodGroup});
			setMembership(data.membership);
			message.success("Saved");
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const leave = async () => {
		try {
			await axios.delete("/api/v1/workplace/me");
			setMembership(null);
			message.success(`You've left ${possessive(membership.companyName)} programme`);
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	return (
		<Card id="workplace" className="!rounded-xl !mt-6" title="Workplace Programme">
			<div className="flex items-center gap-3 mb-4">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{membership.companyLogoUrl && <img src={membership.companyLogoUrl} alt="" className="max-h-10 max-w-[100px] object-contain" />}
				<div>
					<div className="font-semibold text-ink">{membership.companyName}</div>
					<div className="text-xs text-gray-500">
						Joined {dayjs(membership.joinedAt).format("DD MMM YYYY")}
						{membership.workEmail ? ` · ${membership.workEmail}` : ""}
					</div>
				</div>
			</div>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
				{membership.offices.length > 0 && (
					<div>
						<div className="text-sm text-gray-600 mb-1">Office</div>
						<Select className="w-full" allowClear value={draft.officeId ?? undefined} onChange={(value) => setDraft({...draft, officeId: value ?? null})} options={membership.offices.map((office) => ({value: office.id, label: office.locationName}))} />
					</div>
				)}
				<div>
					<div className="text-sm text-gray-600 mb-1">Department</div>
					<Input value={draft.department ?? ""} maxLength={60} onChange={(event) => setDraft({...draft, department: event.target.value})} />
				</div>
			</div>
			<div className="text-sm text-gray-600 mb-2">Your company sees totals only. Your contact and health details are never shared.</div>
			<div className="flex flex-col gap-1 mb-4">
				<Checkbox checked={draft.shareName} onChange={(event) => setDraft({...draft, shareName: event.target.checked, shareBloodGroup: event.target.checked && draft.shareBloodGroup})}>
					Show my name and donation count to {membership.companyName}
				</Checkbox>
				<Checkbox checked={draft.shareBloodGroup} disabled={!draft.shareName} onChange={(event) => setDraft({...draft, shareBloodGroup: event.target.checked})}>
					Also show my blood group
				</Checkbox>
			</div>
			<div className="flex flex-wrap gap-2 justify-between">
				<Popconfirm title="Leave This Programme?" description="Your donor profile and NGO stay the same." onConfirm={leave}>
					<Button danger>Leave Programme</Button>
				</Popconfirm>
				<Button type="primary" loading={saving} onClick={save}>
					Save
				</Button>
			</div>
		</Card>
	);
};

export default WorkplaceMembershipCard;
