"use client";

import React, {useState} from "react";
import axios from "axios";
import {App, Button, Form, Input, Select} from "antd";
import {ENQUIRY_KINDS} from "@/data/Company";
import showValidationErrors from "@/utils/showValidationErrors";

type TKind = "CAMP" | "CSR" | "DONATION" | "OTHER";

// Signed-in company asks NearBlood for an office camp, CSR partnership or donation details
const CompanyEnquiryForm = ({kinds, defaultKind, messagePlaceholder, onSent}: {kinds: TKind[]; defaultKind: TKind; messagePlaceholder: string; onSent?: () => void}) => {
	const {message} = App.useApp();
	const [form] = Form.useForm();
	const [sending, setSending] = useState(false);

	const submit = async (values: {kind: TKind; city?: string; message: string}) => {
		try {
			setSending(true);
			await axios.post("/api/v1/company/enquiries", values);
			message.success("Sent. Our team will reply by email within 2 working days.");
			form.resetFields();
			onSent?.();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSending(false);
		}
	};

	return (
		<Form form={form} layout="vertical" initialValues={{kind: defaultKind}} onFinish={submit}>
			{kinds.length > 1 && (
				<Form.Item label="Topic" name="kind">
					<Select options={ENQUIRY_KINDS.filter((item) => kinds.includes(item.value as TKind)).map((item) => ({value: item.value, label: item.label}))} />
				</Form.Item>
			)}
			{kinds.length === 1 && (
				<Form.Item name="kind" hidden>
					<Input />
				</Form.Item>
			)}
			<Form.Item label="City / Office" name="city">
				<Input maxLength={80} />
			</Form.Item>
			<Form.Item label="Details" name="message" rules={[{required: true, min: 5, message: "Tell us a little more"}]}>
				<Input.TextArea rows={4} maxLength={1000} placeholder={messagePlaceholder} />
			</Form.Item>
			<Button type="primary" htmlType="submit" loading={sending}>
				Send to NearBlood
			</Button>
		</Form>
	);
};

export default CompanyEnquiryForm;
