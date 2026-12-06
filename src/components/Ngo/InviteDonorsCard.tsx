"use client";

import React, {useEffect, useRef, useState} from "react";
import axios from "axios";
import {useSession} from "next-auth/react";
import {QRCodeCanvas} from "qrcode.react";
import {Button, Card, Input, message} from "antd";
import {CopyOutlined, DownloadOutlined, ShareAltOutlined, WhatsAppOutlined} from "@ant-design/icons";
import {getJoinNgoPath} from "@/utils/joinNgo";

// Shareable link + QR code people can use to sign up as donors under this NGO (lands on /join/<id>)
const InviteDonorsCard = () => {
	const {data: session} = useSession();
	const organisationId = session?.user?.organisationId;
	const [ngoName, setNgoName] = useState("our NGO");
	const qrWrapperRef = useRef<HTMLDivElement>(null);
	// Read in an effect: there is no window while the page renders on the server
	const [origin, setOrigin] = useState("");
	const [canShareNatively, setCanShareNatively] = useState(false);

	useEffect(() => {
		setOrigin(window.location.origin);
		setCanShareNatively(typeof navigator.share === "function");
	}, []);

	useEffect(() => {
		if (!organisationId) return;
		axios
			.get(`/api/v1/public/ngos/${organisationId}`)
			.then(({data}) => data?.ngo?.name && setNgoName(data.ngo.name))
			.catch(() => undefined);
	}, [organisationId]);

	if (!organisationId || !origin) return null;

	const inviteUrl = `${origin}${getJoinNgoPath(organisationId)}`;
	const shareText = `Join ${ngoName} as a blood donor on NearBlood. We'll contact you only when a patient near you needs your blood group. Register here: ${inviteUrl}`;

	const copy = async (text: string, done: string) => {
		try {
			await navigator.clipboard.writeText(text);
			message.success(done);
		} catch {
			message.error("Couldn't copy. Please select the link and copy it.");
		}
	};

	const shareNative = async () => {
		try {
			await navigator.share({title: `Join ${ngoName} on NearBlood`, text: shareText, url: inviteUrl});
		} catch {
			// Cancelled by the user, or not supported: the other buttons still work
		}
	};

	const downloadQr = () => {
		const canvas = qrWrapperRef.current?.querySelector("canvas");
		if (!canvas) return;
		const link = document.createElement("a");
		link.download = "nearblood-donor-signup-qr.png";
		link.href = canvas.toDataURL("image/png");
		link.click();
	};

	return (
		<Card className="!rounded-xl !mb-6 !border-red-100 !bg-red-50/40">
			<div className="flex flex-col md:flex-row gap-6 md:items-center">
				<div className="flex-1 min-w-0">
					<div className="font-semibold text-gray-900 text-base">Invite people to join as your donors</div>
					<p className="text-sm text-gray-600 mt-1 mb-3">
						Share this link in your WhatsApp groups, social media or at camps. People who sign up through it are added to your <strong>Pending approval</strong> list.
					</p>
					<Input readOnly value={inviteUrl} onFocus={(e) => e.target.select()} className="!mb-3" />
					<div className="flex flex-wrap gap-2">
						<Button type="primary" icon={<CopyOutlined />} onClick={() => copy(inviteUrl, "Link copied")}>
							Copy Link
						</Button>
						<Button icon={<WhatsAppOutlined />} href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
							Share on WhatsApp
						</Button>
						<Button icon={<CopyOutlined />} onClick={() => copy(shareText, "Message copied")}>
							Copy Message
						</Button>
						{canShareNatively && (
							<Button icon={<ShareAltOutlined />} onClick={shareNative}>
								More
							</Button>
						)}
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

export default InviteDonorsCard;
