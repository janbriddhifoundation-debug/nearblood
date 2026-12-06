"use client";

import React, {useState} from "react";
import axios from "axios";
import {App, Button} from "antd";
import {MailOutlined} from "@ant-design/icons";
import {getErrorMessage} from "@/utils/getErrorMessage";

// For approved NGOs: sends the "your NGO is approved" email again
const ResendApprovalEmailButton = ({ngoId}: {ngoId: string}) => {
	const {message, modal} = App.useApp();
	const [sending, setSending] = useState(false);

	const resend = async () => {
		try {
			setSending(true);
			const {data} = await axios.post(`/api/v1/admin/ngo/${ngoId}/resend-approval-email`);
			message.success(`Approval email sent to ${data.sentTo}`);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setSending(false);
		}
	};

	return (
		<Button
			icon={<MailOutlined />}
			loading={sending}
			onClick={() => modal.confirm({title: "Send the Approval Email Again?", content: "The NGO's account email gets the \"Your organisation is approved\" message with a link to their dashboard.", okText: "Send Email", onOk: resend})}>
			Resend Approval Email
		</Button>
	);
};

export default ResendApprovalEmailButton;
