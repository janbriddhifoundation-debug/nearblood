"use client";

import React, {useState} from "react";
import axios from "axios";
import {Button, Form, Input, Result, Select} from "antd";
import {CONTACT_TOPICS} from "@/validationSchema/contactSchema";
import showValidationErrors from "@/utils/showValidationErrors";
import {trackPixel} from "@/utils/metaPixel";

type TValues = {topic: string; name: string; email: string; message: string; website?: string};

// Contact form on /contact: no sign-in needed. The message goes to the support inbox.
const ContactForm = () => {
	const [form] = Form.useForm<TValues>();
	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);

	const submit = async (values: TValues) => {
		try {
			setSending(true);
			await axios.post("/api/v1/public/contact", values);
			void trackPixel("Contact", {content_name: "contact_form"});
			setSent(true);
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSending(false);
		}
	};

	if (sent)
		return (
			<Result
				status="success"
				title="Thank you, we've got your message"
				subTitle="Our team will reply by email within 2 working days. We've sent you a confirmation."
				extra={
					<Button
						onClick={() => {
							form.resetFields();
							setSent(false);
						}}>
						Send Another Message
					</Button>
				}
			/>
		);

	return (
		<Form form={form} layout="vertical" onFinish={submit} requiredMark={false} size="large">
			<Form.Item label="What is it about?" name="topic" rules={[{required: true, message: "Please choose a topic"}]}>
				<Select placeholder="Choose a topic" options={CONTACT_TOPICS.map((topic) => ({value: topic, label: topic}))} />
			</Form.Item>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
				<Form.Item label="Your Name" name="name" rules={[{required: true, min: 2, message: "Enter your name"}]}>
					<Input maxLength={80} autoComplete="name" />
				</Form.Item>
				<Form.Item label="Email" name="email" rules={[{required: true, type: "email", message: "Enter a valid email"}]} extra="We'll reply to this address.">
					<Input autoComplete="email" inputMode="email" />
				</Form.Item>
			</div>
			<Form.Item label="Message" name="message" rules={[{required: true, min: 10, message: "Please write at least 10 characters"}]}>
				<Input.TextArea rows={5} maxLength={3000} showCount placeholder="How can we help? For a donation, include the payment ID from your receipt." />
			</Form.Item>
			{/* Honeypot for bots: hidden from people and screen readers */}
			<Form.Item name="website" className="!hidden" aria-hidden>
				<Input tabIndex={-1} autoComplete="off" />
			</Form.Item>
			<Button type="primary" htmlType="submit" loading={sending} className="!h-12 !px-8 !font-semibold">
				Send Message
			</Button>
		</Form>
	);
};

export default ContactForm;
