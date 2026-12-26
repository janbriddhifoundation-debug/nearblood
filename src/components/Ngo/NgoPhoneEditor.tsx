"use client";

import React, {useState} from "react";
import axios from "axios";
import {App, Button, Input} from "antd";
import {EditOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {ngoPhoneSchema} from "@/validationSchema/ngoContactSchema";

type NgoPhoneEditorProps = {
	phone?: string | null;
	// PATCH endpoint: the NGO's own profile, or the admin's NGO page
	endpoint: string;
	onSaved: (phone: string) => void;
};

// Shows the contact person's phone with an edit button
const NgoPhoneEditor = ({phone, endpoint, onSaved}: NgoPhoneEditorProps) => {
	const {message} = App.useApp();
	const [value, setValue] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	const save = async () => {
		const result = ngoPhoneSchema.safeParse({phone: value ?? ""});
		if (!result.success) return message.error(result.error.issues[0].message);
		try {
			setSaving(true);
			await axios.patch(endpoint, result.data);
			onSaved(result.data.phone);
			setValue(null);
			message.success("Phone number updated");
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSaving(false);
		}
	};

	if (value === null) {
		return (
			<span className="inline-flex items-center gap-1">
				{phone || "-"}
				<Button type="link" size="small" icon={<EditOutlined />} onClick={() => setValue(phone ?? "")}>
					Edit
				</Button>
			</span>
		);
	}

	return (
		<div className="flex flex-wrap items-center gap-2">
			<Input aria-label="Contact phone number" className="!w-40" inputMode="numeric" maxLength={10} value={value} disabled={saving} onChange={(event) => setValue(event.target.value)} onPressEnter={save} />
			<Button type="primary" size="small" loading={saving} onClick={save}>
				Save
			</Button>
			<Button size="small" disabled={saving} onClick={() => setValue(null)}>
				Cancel
			</Button>
		</div>
	);
};

export default NgoPhoneEditor;
