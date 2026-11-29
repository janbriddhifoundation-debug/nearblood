"use client";

import React, {useState} from "react";
import {Button, Upload, UploadProps, message} from "antd";
import {PictureOutlined, UploadOutlined} from "@ant-design/icons";

interface SiteImageUploadProps {
	imageUrl: string | null;
	onUploaded: (filekey: string, url: string) => void;
	label?: string;
}

// Uploads a public site image (supporter logo, testimonial photo) to R2's site-content folder
const SiteImageUpload: React.FC<SiteImageUploadProps> = ({imageUrl, onUploaded, label = "Upload image"}) => {
	const [uploading, setUploading] = useState(false);

	const uploadProps: UploadProps = {
		name: "file",
		showUploadList: false,
		accept: ".png,.jpg,.jpeg,.webp",
		action: "/api/v1/upload-file",
		data: {type: "TEMP_SITE_IMAGE"},
		beforeUpload(file) {
			const ok = file.size / 1024 / 1024 < 2;
			if (!ok) message.error("Image must be smaller than 2MB");
			return ok || Upload.LIST_IGNORE;
		},
		onChange(info) {
			setUploading(info.file.status === "uploading");
			if (info.file.status === "done" && info.file.response?.filekey) onUploaded(info.file.response.filekey, info.file.response.url);
			if (info.file.status === "error") message.error(info.file.response?.error ?? "Upload failed");
		},
	};

	return (
		<div className="flex items-center gap-4">
			<div className="h-16 w-28 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
				{imageUrl ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={imageUrl} alt="" className="max-h-14 max-w-24 object-contain" />
				) : (
					<PictureOutlined className="text-xl !text-gray-300" />
				)}
			</div>
			<Upload {...uploadProps}>
				<Button icon={<UploadOutlined />} loading={uploading}>
					{imageUrl ? "Replace" : label}
				</Button>
			</Upload>
		</div>
	);
};

export default SiteImageUpload;
