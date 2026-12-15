"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import Image from "next/image";
import {Button, Card, Popconfirm, Upload, UploadProps, message} from "antd";
import {DeleteOutlined, PictureOutlined, UploadOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TLogoUploadProps = {endpoint?: string; uploadType?: string; title?: string; text?: string};

const NGO_TEXT = "Your logo appears next to the NearBlood logo on every donation certificate you issue, and on your NGO card on the NearBlood home page. Use a PNG with a transparent or white background, at least 400px wide.";

// NGO logo (also used for company logos), shown next to the NearBlood logo on donation certificates
const NgoLogoUpload = ({endpoint = "/api/v1/ngo/logo", uploadType = "TEMP_NGO_LOGO", title = "Organisation Logo", text = NGO_TEXT}: TLogoUploadProps) => {
	const [logoUrl, setLogoUrl] = useState<string | null>(null);
	const [uploading, setUploading] = useState(false);

	useEffect(() => {
		axios
			.get(endpoint)
			.then(({data}) => setLogoUrl(data.logoUrl))
			.catch(() => setLogoUrl(null));
	}, [endpoint]);

	const saveLogo = async (logoFilekey: string | null) => {
		try {
			const {data} = await axios.put(endpoint, {logoFilekey});
			setLogoUrl(data.logoUrl);
			message.success(logoFilekey ? "Logo saved" : "Logo removed");
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const uploadProps: UploadProps = {
		name: "file",
		showUploadList: false,
		accept: ".png,.jpg,.jpeg,.webp",
		action: "/api/v1/upload-file",
		data: {type: uploadType},
		beforeUpload(file) {
			const ok = file.size / 1024 / 1024 < 2;
			if (!ok) message.error("Logo must be smaller than 2MB");
			return ok || Upload.LIST_IGNORE;
		},
		onChange(info) {
			setUploading(info.file.status === "uploading");
			if (info.file.status === "done" && info.file.response?.filekey) void saveLogo(info.file.response.filekey);
			if (info.file.status === "error") message.error(info.file.response?.error ?? "Upload failed");
		},
	};

	return (
		<Card className="!rounded-xl" title={title}>
			<div className="flex flex-col md:flex-row gap-6 items-start">
				<div className="flex-1">
					<p className="text-sm text-gray-600 mb-4">{text}</p>
					<div className="flex gap-2">
						<Upload {...uploadProps}>
							<Button icon={<UploadOutlined />} loading={uploading}>
								{logoUrl ? "Replace logo" : "Upload logo"}
							</Button>
						</Upload>
						{logoUrl && (
							<Popconfirm title="Remove Your Logo?" onConfirm={() => saveLogo(null)}>
								<Button icon={<DeleteOutlined />} danger>
									Remove
								</Button>
							</Popconfirm>
						)}
					</div>
				</div>

				{/* Preview of the certificate header */}
				<div className="w-full md:w-[320px] rounded-xl border border-gray-200 p-4">
					<div className="text-xs text-gray-500 mb-3">Certificate header preview</div>
					<div className="flex items-center justify-center gap-4">
						<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[120px] h-auto" />
						<span className="h-10 w-px bg-gray-200" aria-hidden />
						{logoUrl ? (
							// eslint-disable-next-line @next/next/no-img-element
							<img src={logoUrl} alt="Your logo" className="max-h-12 max-w-[120px] object-contain" />
						) : (
							<div className="h-12 w-[100px] rounded-lg bg-gray-50 border border-dashed border-gray-300 flex items-center justify-center text-gray-400">
								<PictureOutlined />
							</div>
						)}
					</div>
				</div>
			</div>
		</Card>
	);
};

export default NgoLogoUpload;
