"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {signOut} from "next-auth/react";
import {Alert, Button, Card, Tag} from "antd";
import {ClockCircleOutlined, CustomerServiceOutlined, EditOutlined, LogoutOutlined, MailOutlined, SafetyCertificateOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {useUserStore} from "@/stores/useUserStore";

const NEXT_STEPS = [
	{icon: <SafetyCertificateOutlined />, title: "We Verify Your Company", text: "We check the company details and the coordinator's work email."},
	{icon: <MailOutlined />, title: "Watch Your Email", text: "Once approved you get an invite link and QR code to share with employees."},
	{icon: <ClockCircleOutlined />, title: "Usually 1–2 Working Days", text: "We may email you if we need more details."},
];

// Company registered, waiting for an admin (or asked to make changes)
const Page = () => {
	const company = useUserStore((state) => state.user?.company);
	const rejected = !!company?.rejectedAt;

	return (
		<div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
			<Card className="max-w-xl w-full !rounded-xl !shadow-lg">
				<div className="text-center">
					<div className="flex justify-center mb-6">
						<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[170px] h-auto" />
					</div>
					<Tag color={rejected ? "orange" : "gold"} className="!mb-3">
						{rejected ? "Changes Needed" : "Under Review"}
					</Tag>
					<h1 className="text-2xl font-bold text-gray-900 mb-2">{rejected ? "Please Update Your Registration" : `${company?.name ?? "Your Company"} Is Awaiting Approval`}</h1>
					<p className="text-gray-600 mb-6">{rejected ? "Our team needs a few changes before your programme can go live. We've emailed you the details." : "Thank you for starting an employee blood donor programme with NearBlood."}</p>
				</div>

				{rejected ? (
					<Alert type="warning" showIcon className="!mb-6" message="Update your details and submit again." action={<Link href="/company/registration"><Button size="small" type="primary" icon={<EditOutlined />}>Update</Button></Link>} />
				) : (
					<ul className="space-y-3 mb-6 p-0 list-none">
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
				)}

				<div className="flex flex-col sm:flex-row justify-center gap-3">
					<Link href="/contact">
						<Button size="large" icon={<CustomerServiceOutlined />} className="w-full">
							Contact Support
						</Button>
					</Link>
					<Button size="large" icon={<LogoutOutlined />} onClick={() => signOut({callbackUrl: "/"})}>
						Log Out
					</Button>
				</div>
			</Card>
		</div>
	);
};

export default Page;
