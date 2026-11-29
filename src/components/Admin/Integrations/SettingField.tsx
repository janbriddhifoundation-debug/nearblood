"use client";

import React, {useState} from "react";
import {Button, Input, Tag} from "antd";
import {CheckCircleFilled} from "@ant-design/icons";

export function SettingField({label, hint, children}: {label: string; hint?: React.ReactNode; children: React.ReactNode}) {
	return (
		<div>
			<label className="block font-medium mb-1 text-gray-700">{label}</label>
			{children}
			{hint && <div className="text-xs text-gray-500 mt-1">{hint}</div>}
		</div>
	);
}

interface SecretFieldProps {
	label: string;
	hint?: React.ReactNode;
	isSet: boolean;
	value: string;
	onChange: (value: string) => void;
}

// Write-only secret: shows whether one is stored, and lets an admin replace it. The stored value is never shown.
export function SecretField({label, hint, isSet, value, onChange}: SecretFieldProps) {
	const [editing, setEditing] = useState(!isSet);

	return (
		<SettingField label={label} hint={hint}>
			{isSet && !editing ? (
				<div className="flex items-center gap-3">
					<Tag color="success" icon={<CheckCircleFilled />}>
						Configured
					</Tag>
					<Button size="small" onClick={() => setEditing(true)}>
						Replace
					</Button>
				</div>
			) : (
				<Input.Password value={value} onChange={(e) => onChange(e.target.value)} placeholder={isSet ? "Enter a new value to replace the saved one" : "Not set"} autoComplete="new-password" />
			)}
		</SettingField>
	);
}
