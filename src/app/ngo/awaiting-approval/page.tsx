"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {signOut} from "next-auth/react";
import {Button, Card, Tag} from "antd";
import {ClockCircleOutlined, CustomerServiceOutlined, HomeOutlined, LogoutOutlined, MailOutlined, SafetyCertificateOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";

const NEXT_STEPS = [
	{icon: <SafetyCertificateOutlined />, title: "We Check Your Documents", text: "Our team verifies your registration documents and contact person."},
	{icon: <MailOutlined />, title: "Watch Your Email", text: "We email you as soon as your NGO is approved."},
	{icon: <ClockCircleOutlined />, title: "Usually 1–3 Working Days", text: "Some reviews take longer if we need more details from you."},
];

// Shown to NGO accounts whose registration is submitted but not yet approved by an admin
const Page = () => (
	<div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
		<Card className="max-w-xl w-full !rounded-xl !shadow-lg">
			<div className="text-center">
				<div className="flex justify-center mb-6">
					<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[170px] h-auto" />
				</div>
				<div className="mx-auto mb-4 h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
					<ClockCircleOutlined className="text-3xl !text-amber-500" />
				</div>
				<Tag color="gold" className="!mb-3">
					Under Review
				</Tag>
				<h1 className="text-2xl font-bold text-gray-900 mb-2">Your NGO Is Awaiting Approval</h1>
				<p className="text-gray-600 mb-6">Thank you for registering your organisation with NearBlood. We review every NGO before it goes live so patients and donors can trust the platform.</p>
			</div>

			<ul className="space-y-3 mb-6">
				{NEXT_STEPS.map((step) => (
					<li key={step.title} className="flex gap-3 rounded-lg bg-gray-50 p-3">
						<span className="flex-none h-9 w-9 rounded-full bg-brand-soft text-brand flex items-center justify-center">{step.icon}</span>
						<span>
							<span className="block font-semibold text-gray-900">{step.title}</span>
							<span className="block text-sm text-gray-600">{step.text}</span>
						</span>
					</li>
				))}
			</ul>

			<div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3">
				<Link href="/contact">
					<Button type="primary" size="large" icon={<CustomerServiceOutlined />} className="w-full">
						Contact Support
					</Button>
				</Link>
				<Link href="/">
					<Button size="large" icon={<HomeOutlined />} className="w-full">
						Home
					</Button>
				</Link>
				<Button size="large" icon={<LogoutOutlined />} onClick={() => signOut({callbackUrl: "/"})}>
					Log Out
				</Button>
			</div>
		</Card>
	</div>
);

export default Page;
