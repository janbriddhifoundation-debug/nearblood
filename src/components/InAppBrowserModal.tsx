"use client";

import React, {useEffect, useState} from "react";
import {Button, Modal, message} from "antd";
import {CopyOutlined, ExportOutlined} from "@ant-design/icons";
import Show from "@/components/Show";
import {useSignInStore} from "@/stores/useSignInStore";
import {getMobilePlatform, getOpenInBrowserUrl} from "@/utils/inAppBrowser";
import {trackPixel} from "@/utils/metaPixel";

// Mounted once (app/providers.tsx). Google blocks sign-in inside the Facebook / Instagram app browsers,
// so people who arrive from an ad are sent to Chrome or Safari to register.
const InAppBrowserModal = () => {
	const {inAppOpen, hideInApp} = useSignInStore();
	const [pageUrl, setPageUrl] = useState("");
	const [platform, setPlatform] = useState<"android" | "ios" | "other">("other");

	useEffect(() => {
		if (!inAppOpen) return;
		setPageUrl(window.location.href);
		setPlatform(getMobilePlatform());
		void trackPixel("InAppBrowserPrompt", {page: window.location.pathname}, {custom: true});
	}, [inAppOpen]);

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(pageUrl);
			message.success("Link copied. Paste it in Chrome or Safari.");
		} catch {
			message.info(pageUrl);
		}
	};

	const browserName = platform === "ios" ? "Safari" : "Chrome";

	return (
		<Modal open={inAppOpen} centered width={420} footer={null} onCancel={hideInApp} title={<div className="font-display text-lg">Open NearBlood in {browserName}</div>}>
			<p className="text-sm text-gray-600 mb-4">You&apos;re inside the Facebook or Instagram app, where Google sign-in doesn&apos;t work. Open this page in {browserName} to register. It takes one tap.</p>

			<Show IF={platform !== "other" && !!pageUrl}>
				<Button type="primary" size="large" block icon={<ExportOutlined />} href={pageUrl ? getOpenInBrowserUrl(pageUrl, platform) : undefined} className="!h-[44px] !font-semibold">
					Open in {browserName}
				</Button>
			</Show>

			<Button size="large" block icon={<CopyOutlined />} onClick={copyLink} className="!mt-3">
				Copy Link
			</Button>

			<p className="text-xs text-gray-500 mt-4 mb-0">If nothing opens, tap the {platform === "ios" ? "•••" : "⋮"} menu at the top of this screen and choose &quot;Open in browser&quot;.</p>
		</Modal>
	);
};

export default InAppBrowserModal;
