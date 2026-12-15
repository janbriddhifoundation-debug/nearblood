"use client";

import React, {useState} from "react";
import axios from "axios";
import {Button, Form, Input, Result, Select} from "antd";
import {ENQUIRY_KINDS} from "@/data/Company";
import showValidationErrors from "@/utils/showValidationErrors";
import {trackPixel} from "@/utils/metaPixel";

type TValues = {kind: string; name: string; companyName: string; email: string; phone?: string; city?: string; message?: string; website?: string};

// "Talk to us" on /for-companies: no sign-in needed
const CompanyEnquiryPublicForm = () => {
	const [form] = Form.useForm<TValues>();
	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);

	const submit = async (values: TValues) => {
		try {
			setSending(true);
			await axios.post("/api/v1/public/company-enquiry", values);
			void trackPixel("Contact", {content_name: "company_enquiry"});
			setSent(true);
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSending(false);
		}
	};

	if (sent) return <Result status="success" title="Thank you, we've got your message" subTitle="Our team will reply by email within 2 working days. We've sent you a copy." />;

	return (
		<Form form={form} layout="vertical" initialValues={{kind: "PROGRAMME"}} onFinish={submit} requiredMark="optional">
			<Form.Item label="What would you like to do?" name="kind">
				<Select options={ENQUIRY_KINDS.map((item) => ({value: item.value, label: item.label}))} />
			</Form.Item>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
				<Form.Item label="Your Name" name="name" rules={[{required: true, min: 2, message: "Enter your name"}]}>
					<Input maxLength={80} autoComplete="name" />
				</Form.Item>
				<Form.Item label="Company" name="companyName" rules={[{required: true, min: 2, message: "Enter the company name"}]}>
					<Input maxLength={120} autoComplete="organization" />
				</Form.Item>
				<Form.Item label="Work Email" name="email" rules={[{required: true, type: "email", message: "Enter a valid email"}]}>
					<Input autoComplete="email" />
				</Form.Item>
				<Form.Item label="Mobile" name="phone" rules={[{pattern: /^[6-9]\d{9}$/, message: "Enter a 10-digit mobile number"}]}>
					<Input addonBefore="+91" maxLength={10} inputMode="numeric" autoComplete="tel-national" />
				</Form.Item>
			</div>
			<Form.Item label="City" name="city">
				<Input maxLength={80} />
			</Form.Item>
			<Form.Item label="Message" name="message">
				<Input.TextArea rows={3} maxLength={1000} placeholder="Number of employees, offices, what you have in mind" />
			</Form.Item>
			{/* Honeypot for bots: hidden from people and screen readers */}
			<Form.Item name="website" className="!hidden" aria-hidden>
				<Input tabIndex={-1} autoComplete="off" />
			</Form.Item>
			<Button type="primary" htmlType="submit" loading={sending} className="!h-12 !px-7 !font-semibold">
				Send Message
			</Button>
		</Form>
	);
};

export default CompanyEnquiryPublicForm;
