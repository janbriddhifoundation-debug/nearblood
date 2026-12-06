"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import {Card, Switch, message} from "antd";
import {WhatsAppOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";

// Lets a person (or NGO) turn WhatsApp updates on or off. Replying STOP on WhatsApp also turns them off.
const WhatsappOptInSwitch = ({description}: {description: string}) => {
	const [optIn, setOptIn] = useState<boolean | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		axios
			.get("/api/v1/me/whatsapp")
			.then(({data}) => setOptIn(!!data.optIn))
			.catch(() => setOptIn(false));
	}, []);

	const change = async (value: boolean) => {
		try {
			setSaving(true);
			await axios.patch("/api/v1/me/whatsapp", {optIn: value});
			setOptIn(value);
			message.success(value ? "WhatsApp updates turned on" : "WhatsApp updates turned off");
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSaving(false);
		}
	};

	return (
		<Card size="small" className="!rounded-xl">
			<div className="flex items-start gap-3">
				<WhatsAppOutlined className="text-2xl !text-green-600 mt-1" />
				<div className="flex-1">
					<div className="font-medium">WhatsApp updates</div>
					<div className="text-sm text-gray-500">{description}</div>
				</div>
				<Switch checked={!!optIn} loading={optIn === null || saving} onChange={change} aria-label="WhatsApp Updates" />
			</div>
		</Card>
	);
};

export default WhatsappOptInSwitch;
