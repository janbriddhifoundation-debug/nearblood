"use client";

import React, {useEffect, useRef, useState} from "react";
import {QRCodeCanvas} from "qrcode.react";
import {App, Button, Card, Input} from "antd";
import {CopyOutlined, DownloadOutlined, MailOutlined, WhatsAppOutlined} from "@ant-design/icons";
import {getWorkplaceJoinPath, possessive} from "@/data/Company";

// Invite link + QR employees use to join the company's blood donor programme (/workplace/<code>)
const CompanyInviteCard = ({companyName, inviteCode, requireWorkEmail}: {companyName: string; inviteCode: string; requireWorkEmail: boolean}) => {
	const {message} = App.useApp();
	const qrWrapperRef = useRef<HTMLDivElement>(null);
	const [origin, setOrigin] = useState("");

	useEffect(() => setOrigin(window.location.origin), []);
	if (!origin) return null;

	const inviteUrl = `${origin}${getWorkplaceJoinPath(inviteCode)}`;
	const shareText = `${companyName} has started an employee blood donor programme with NearBlood. Join in 2 minutes: you'll only be contacted when a patient near you needs your blood group. ${inviteUrl}`;
	const mailHref = `mailto:?subject=${encodeURIComponent(`Join ${possessive(companyName)} blood donor programme`)}&body=${encodeURIComponent(shareText)}`;

	const copy = async (text: string, done: string) => {
		try {
			await navigator.clipboard.writeText(text);
			message.success(done);
		} catch {
			message.error("Couldn't copy. Please select the text and copy it.");
		}
	};

	const downloadQr = () => {
		const canvas = qrWrapperRef.current?.querySelector("canvas");
		if (!canvas) return;
		const link = document.createElement("a");
		link.download = "nearblood-employee-donor-qr.png";
		link.href = canvas.toDataURL("image/png");
		link.click();
	};

	return (
		<Card className="!rounded-xl !mb-6 !border-red-100 !bg-red-50/40">
			<div className="flex flex-col md:flex-row gap-6 md:items-center">
				<div className="flex-1 min-w-0">
					<div className="font-semibold text-gray-900 text-base">Invite your employees</div>
					<p className="text-sm text-gray-600 mt-1 mb-3">
						Share this link on your intranet, in an all-staff email, or print the QR for notice boards and the cafeteria.
						{requireWorkEmail ? " Employees confirm their work email when they join." : ""}
					</p>
					<Input readOnly value={inviteUrl} onFocus={(event) => event.target.select()} className="!mb-3" />
					<div className="flex flex-wrap gap-2">
						<Button type="primary" icon={<CopyOutlined />} onClick={() => copy(inviteUrl, "Link copied")}>
							Copy Link
						</Button>
						<Button icon={<MailOutlined />} href={mailHref}>
							Email
						</Button>
						<Button icon={<WhatsAppOutlined />} href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
							WhatsApp
						</Button>
						<Button icon={<CopyOutlined />} onClick={() => copy(shareText, "Message copied")}>
							Copy Message
						</Button>
					</div>
				</div>
				<div className="flex flex-col items-center gap-2">
					<div ref={qrWrapperRef} className="bg-white p-3 rounded-lg border border-gray-200">
						<QRCodeCanvas value={inviteUrl} size={132} level="M" marginSize={1} />
					</div>
					<Button size="small" type="link" icon={<DownloadOutlined />} onClick={downloadQr}>
						Download QR for Posters
					</Button>
				</div>
			</div>
		</Card>
	);
};

export default CompanyInviteCard;
