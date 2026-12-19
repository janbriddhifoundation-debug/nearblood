"use client";

import React, {useCallback, useEffect, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import {signOut} from "next-auth/react";
import {Alert, Button, Card, Tag, Upload, UploadProps, message} from "antd";
import {ClockCircleOutlined, CustomerServiceOutlined, HomeOutlined, LogoutOutlined, MailOutlined, SafetyCertificateOutlined, UploadOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {UPLOAD_RULES, uploadHint} from "@/data/Uploads";
import {checkUploadFile} from "@/utils/checkUploadFile";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";

type TDocument = "regCert" | "govtId";
const DOCUMENTS: {key: TDocument; label: string; hint: string; uploadType: string}[] = [
	{key: "regCert", label: "Registration certificate", hint: "Of your NGO, trust, society or club", uploadType: "TEMP_NGO_REG_CERTIFICATE"},
	{key: "govtId", label: "Contact person's government ID", hint: "Aadhaar, PAN, Voter ID, Passport or Driving Licence", uploadType: "TEMP_NGO_CONTACT_ID_PROOF"},
];

// Documents left out at sign-up: upload each one here; approval needs both
function MissingDocuments() {
	const [missing, setMissing] = useState<Record<TDocument, boolean> | null>(null);

	const fetchStatus = useCallback(async () => {
		try {
			const {data} = await axios.get("/api/v1/ngo/registration");
			setMissing(data?.missing ?? null);
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	}, []);

	useEffect(() => {
		void fetchStatus();
	}, [fetchStatus]);

	const uploadProps = (document: (typeof DOCUMENTS)[number]): UploadProps => ({
		name: "file",
		multiple: false,
		maxCount: 1,
		showUploadList: false,
		accept: UPLOAD_RULES.document.accept,
		beforeUpload: checkUploadFile("document"),
		action: "/api/v1/upload-file",
		data: {type: document.uploadType},
		async onChange(info) {
			if (info.file.status === "error") {
				message.error(info.file.response?.error ?? `${info.file.name} could not be uploaded. Please try again.`);
				return;
			}
			if (info.file.status !== "done" || !info.file.response?.filekey) return;
			try {
				await axios.patch("/api/v1/ngo/registration", {document: document.key, filekey: info.file.response.filekey});
				message.success(`${document.label} uploaded`);
				await fetchStatus();
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	const stillMissing = DOCUMENTS.filter((document) => missing?.[document.key]);
	if (!stillMissing.length) return null;

	return (
		<Alert
			type="warning"
			showIcon
			className="!mb-6"
			message="Upload your documents so we can approve you"
			description={
				<div className="mt-2 space-y-3">
					{stillMissing.map((document) => (
						<div key={document.key} className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
							<div>
								<div className="font-semibold text-gray-900">{document.label}</div>
								<div className="text-xs text-gray-500">
									{document.hint}. {uploadHint("document")}.
								</div>
							</div>
							<Upload {...uploadProps(document)}>
								<Button type="primary" icon={<UploadOutlined />}>
									Upload
								</Button>
							</Upload>
						</div>
					))}
				</div>
			}
		/>
	);
}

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

			<MissingDocuments />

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
