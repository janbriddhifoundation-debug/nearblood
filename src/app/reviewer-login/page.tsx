"use client";

import React, {useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {signIn} from "next-auth/react";
import {Alert, Button, Card, Form, Input} from "antd";
import {LockOutlined, MailOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";

// Email + password sign-in for payment-gateway reviewers only. Everyone else signs in with Google.
export default function ReviewerLoginPage() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const submit = async ({email, password}: {email: string; password: string}) => {
		setLoading(true);
		setError(null);
		const result = await signIn("reviewer", {email, password, redirect: false});
		if (result?.error) {
			setError("That email and password didn't work. Check them and try again.");
			setLoading(false);
			return;
		}
		window.location.href = "/user/dashboard";
	};

	return (
		<div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
			<div className="w-full max-w-md">
				<Link href="/" className="flex justify-center mb-6">
					<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[170px] h-auto" priority />
				</Link>
				<Card className="!rounded-2xl !border-gray-200">
					<h1 className="text-xl font-semibold text-ink m-0">Reviewer sign-in</h1>
					<p className="text-sm text-gray-500 mt-1 mb-6">For payment partners reviewing NearBlood. Everyone else, please sign in with Google from the home page.</p>
					{error && <Alert type="error" showIcon message={error} className="!mb-4" />}
					<Form layout="vertical" onFinish={submit} requiredMark={false}>
						<Form.Item name="email" label="Email" rules={[{required: true, type: "email", message: "Enter the reviewer email"}]}>
							<Input prefix={<MailOutlined className="text-gray-400" />} autoComplete="username" size="large" />
						</Form.Item>
						<Form.Item name="password" label="Password" rules={[{required: true, message: "Enter the password"}]}>
							<Input.Password prefix={<LockOutlined className="text-gray-400" />} autoComplete="current-password" size="large" />
						</Form.Item>
						<Button type="primary" htmlType="submit" size="large" block loading={loading}>
							Sign in
						</Button>
					</Form>
					<p className="text-xs text-gray-500 mt-6 mb-0">After signing in, open the demo request on the dashboard and choose <strong>Thank the NGO</strong> to reach the payment checkout.</p>
				</Card>
			</div>
		</div>
	);
}
