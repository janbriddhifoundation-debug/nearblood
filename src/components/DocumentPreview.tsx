"use client";

import React from "react";
import {Image} from "antd";
import {FilePdfOutlined, ExportOutlined} from "@ant-design/icons";
import {isPdfUrl} from "@/data/Uploads";

interface DocumentPreviewProps {
	url: string;
	alt: string;
	height?: number;
	compact?: boolean; // small thumbnail for table cells
}

// Shows an uploaded document: images with a zoomable preview, PDFs as a card that opens in a new tab
const DocumentPreview: React.FC<DocumentPreviewProps> = ({url, alt, height = 220, compact = false}) => {
	if (isPdfUrl(url)) {
		return (
			<a
				href={url}
				target="_blank"
				rel="noopener noreferrer"
				className={`flex items-center gap-3 rounded-lg border border-gray-200 !bg-white hover:!bg-gray-50 !text-ink transition-colors ${compact ? "px-2 py-1.5 text-xs" : "px-4 py-3"}`}>
				<FilePdfOutlined className={`!text-brand ${compact ? "text-base" : "text-2xl"}`} />
				<span className="min-w-0 flex-1">
					<span className="block font-medium truncate">{compact ? "PDF" : alt}</span>
					{!compact && <span className="block text-xs text-gray-500">PDF document. Opens in a new tab.</span>}
				</span>
				{!compact && <ExportOutlined className="text-gray-400" />}
			</a>
		);
	}

	if (compact) return <Image src={url} alt={alt} width={64} height={40} className="object-cover rounded" />;

	return (
		<div className="rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center" style={{height}}>
			<Image src={url} alt={alt} height={height} className="!h-full !w-auto max-w-full object-contain" />
		</div>
	);
};

export default DocumentPreview;
