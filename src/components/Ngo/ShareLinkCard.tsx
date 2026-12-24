"use client";

import React, {useEffect, useRef, useState} from "react";
import {QRCodeCanvas} from "qrcode.react";
import {Button, Card, Input, message} from "antd";
import {CopyOutlined, DownloadOutlined, ShareAltOutlined, WhatsAppOutlined} from "@ant-design/icons";

type ShareLinkCardProps = {
	title: string;
	description: React.ReactNode;
	path: string;
	shareTitle: string;
	// Message sent with the link; the link is added at the end
	shareMessage: string;
	qrFilename: string;
};

// A link an NGO can share: copy, WhatsApp, the phone's share menu, and a QR code for posters
const ShareLinkCard = ({title, description, path, shareTitle, shareMessage, qrFilename}: ShareLinkCardProps) => {
	const qrWrapperRef = useRef<HTMLDivElement>(null);
	// Read in an effect: there is no window while the page renders on the server
	const [origin, setOrigin] = useState("");
	const [canShareNatively, setCanShareNatively] = useState(false);

	useEffect(() => {
		setOrigin(window.location.origin);
		setCanShareNatively(typeof navigator.share === "function");
	}, []);

	if (!origin) return null;

	const url = `${origin}${path}`;
	const shareText = `${shareMessage} ${url}`;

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
			await navigator.share({title: shareTitle, text: shareText, url});
		} catch {
			// Cancelled by the user, or not supported: the other buttons still work
		}
	};

	const downloadQr = () => {
		const canvas = qrWrapperRef.current?.querySelector("canvas");
		if (!canvas) return;
		const link = document.createElement("a");
		link.download = qrFilename;
		link.href = canvas.toDataURL("image/png");
		link.click();
	};

	return (
		<Card className="!rounded-xl !mb-6 !border-red-100 !bg-red-50/40">
			<div className="flex flex-col md:flex-row gap-6 md:items-center">
				<div className="flex-1 min-w-0">
					<div className="font-semibold text-gray-900 text-base">{title}</div>
					<p className="text-sm text-gray-600 mt-1 mb-3">{description}</p>
					<Input readOnly value={url} onFocus={(e) => e.target.select()} className="!mb-3" />
					<div className="flex flex-wrap gap-2">
						<Button type="primary" icon={<CopyOutlined />} onClick={() => copy(url, "Link copied")}>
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
						<QRCodeCanvas value={url} size={132} level="M" marginSize={1} />
					</div>
					<Button size="small" type="link" icon={<DownloadOutlined />} onClick={downloadQr}>
						Download QR for Posters
					</Button>
				</div>
			</div>
		</Card>
	);
};

export default ShareLinkCard;
