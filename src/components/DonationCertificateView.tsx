"use client";

import React, {useEffect, useRef, useState} from "react";
import axios from "axios";
import Image from "next/image";
import {BRAND_ASSETS} from "@/data/Brand";
import dayjs from "dayjs";
import html2canvas from "html2canvas";
import {QRCodeCanvas} from "qrcode.react";
import {Button} from "antd";
import {DownloadOutlined} from "@ant-design/icons";

interface DonationCertificateViewProps {
	donorName: string;
	certificateNumber: string;
	generatedAt: string;
	// The NGO that issued it: its logo sits next to NearBlood's
	organisationName?: string | null;
	organisationLogoUrl?: string | null;
	// The donor's employer, when they donated as part of its workplace programme
	companyName?: string | null;
	companyLogoUrl?: string | null;
}

type TSupporter = {id: string; name: string; logoUrl: string | null};

// Printable donation certificate with a QR code to the public verification page.
// Colours are inline hex on purpose: html2canvas can't read Tailwind v4's oklch colours.
const DonationCertificateView: React.FC<DonationCertificateViewProps> = ({donorName, certificateNumber, generatedAt, organisationName, organisationLogoUrl, companyName, companyLogoUrl}) => {
	const ref = useRef<HTMLDivElement | null>(null);
	// Signatory comes from admin settings (Certificates & branding)
	const [signatory, setSignatory] = useState({name: "", title: "", organisationLine: ""});
	// "Supported by" partner logos (admin → Site content)
	const [supporters, setSupporters] = useState<TSupporter[]>([]);

	useEffect(() => {
		axios
			.get("/api/v1/public/supporters", {params: {placement: "certificate"}})
			.then(({data}) => setSupporters((data.data ?? []).filter((supporter: TSupporter) => !!supporter.logoUrl)))
			.catch(() => setSupporters([]));
	}, []);

	useEffect(() => {
		axios
			.get("/api/v1/public/settings")
			.then(({data}) => setSignatory({name: data.settings.certificateSignatoryName, title: data.settings.certificateSignatoryTitle, organisationLine: data.settings.certificateOrganisationLine}))
			.catch(() => setSignatory({name: "", title: "", organisationLine: "NEAR BLOOD"}));
	}, []);

	const date = generatedAt ? dayjs(generatedAt).format("MMMM D, YYYY") : "";
	const verifyUrl = typeof window !== "undefined" ? `${window.location.origin}/view-certificate/${encodeURIComponent(certificateNumber)}` : "";

	const handleDownload = async () => {
		if (!ref.current) return;

		const canvas = await html2canvas(ref.current, {scale: 2, useCORS: true, allowTaint: false});

		canvas.toBlob((blob) => {
			if (!blob) return;
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `${donorName}-${certificateNumber}.png`;
			a.click();
			URL.revokeObjectURL(url);
		}, "image/png");
	};

	return (
		<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div ref={ref} className="relative w-full shadow-lg overflow-hidden border" style={{backgroundColor: "#ffffff", borderColor: "#e5e7eb"}}>
				<div className="absolute z-[1] top-0 left-0 w-8 h-8 sm:w-16 sm:h-16 lg:w-32 lg:h-32 rounded-br-[75px] sm:rounded-br-[112px] lg:rounded-br-[150px]" style={{backgroundColor: "#E11D2E"}} />
				<div className="absolute z-[1] bottom-0 right-0 w-8 h-8 sm:w-16 sm:h-16 lg:w-32 lg:h-32 rounded-tl-[75px] sm:rounded-tl-[112px] lg:rounded-tl-[150px]" style={{backgroundColor: "#E11D2E"}} />

				<div className="scale-75 lg:scale-100 relative z-10 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-12 text-center">
					<div className="flex justify-center items-center gap-4 sm:gap-6 mb-2 sm:mb-3 lg:mb-4">
						<Image src={BRAND_ASSETS.logoPng} alt="NearBlood" className="max-w-[120px] sm:max-w-[150px] lg:max-w-[200px] h-auto" width={2000} height={487} />
						{organisationLogoUrl && (
							<>
								<span className="h-10 sm:h-14 w-px" style={{backgroundColor: "#d1d5db"}} aria-hidden />
								{/* Plain img: same-origin file that html2canvas can draw */}
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src={organisationLogoUrl} alt={organisationName ?? "NGO logo"} className="max-h-10 sm:max-h-14 lg:max-h-16 max-w-[120px] sm:max-w-[160px] object-contain" />
							</>
						)}
						{companyLogoUrl && (
							<>
								<span className="h-10 sm:h-14 w-px" style={{backgroundColor: "#d1d5db"}} aria-hidden />
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src={companyLogoUrl} alt={companyName ?? "Company logo"} className="max-h-10 sm:max-h-14 lg:max-h-16 max-w-[120px] sm:max-w-[160px] object-contain" />
							</>
						)}
					</div>

					<div className="text-3xl sm:text-4xl lg:text-6xl font-bold mb-1">CERTIFICATE</div>
					<div className="text-xl sm:text-2xl lg:text-3xl font-bold mb-6 sm:mb-10 lg:mb-14" style={{color: "#E11D2E"}}>
						OF BLOOD DONATION
					</div>

					<div className="text-sm sm:text-base lg:text-lg font-bold">This certificate is awarded to</div>
					<div className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 sm:mb-3" style={{color: "#111827"}}>
						{donorName}
					</div>

					<div className="text-base sm:text-lg lg:text-xl font-semibold max-w-2xl mx-auto mb-4 sm:mb-5 lg:mb-6 px-2">to honor their selfless act of donating blood, which has helped save lives and bring hope to those in need.</div>

					<div className="font-bold text-base sm:text-lg lg:text-[22px] leading-6 sm:leading-7 lg:leading-[30px]" style={{color: "#374151"}}>
						Given on this day, {date}.
					</div>
					<div className="font-bold text-base sm:text-lg lg:text-[22px] leading-6 sm:leading-7 lg:leading-[30px]" style={{color: "#374151"}}>
						Certificate Number: {certificateNumber}
					</div>
					{organisationName && (
						<div className="mt-1 text-sm sm:text-base" style={{color: "#6b7280"}}>
							Issued in association with <span className="font-semibold" style={{color: "#374151"}}>{organisationName}</span>
						</div>
					)}
					{companyName && (
						<div className="mt-1 text-sm sm:text-base" style={{color: "#6b7280"}}>
							Donated as part of the <span className="font-semibold" style={{color: "#374151"}}>{companyName}</span> employee blood donor programme
						</div>
					)}
					<div className="mb-6 sm:mb-8 lg:mb-10" />

					<div className="mt-6 sm:mt-8 lg:mt-10 relative flex justify-center items-center gap-8">
						<QRCodeCanvas value={verifyUrl} size={100} bgColor="#fff" fgColor="#000000" level="H" marginSize={0} />
						<div>
							<div className="font-bold text-sm sm:text-base lg:text-lg">{signatory.name}</div>
							<div className="font-bold text-sm sm:text-base lg:text-lg" style={{color: "#374151"}}>
								{signatory.title}
							</div>
							<div className="font-bold mt-1 text-sm sm:text-base lg:text-lg">{signatory.organisationLine}</div>
						</div>
					</div>
				</div>

				{supporters.length > 0 && (
					<div className="relative z-10 scale-75 lg:scale-100 pb-3 lg:pb-5 px-6 text-center">
						<div className="text-[10px] sm:text-xs uppercase tracking-widest mb-2" style={{color: "#9ca3af"}}>
							Supported by
						</div>
						<div className="flex flex-wrap justify-center items-center gap-4 sm:gap-8">
							{supporters.map((supporter) => (
								// eslint-disable-next-line @next/next/no-img-element
								<img key={supporter.id} src={supporter.logoUrl!} alt={supporter.name} className="max-h-6 sm:max-h-8 lg:max-h-10 max-w-[90px] sm:max-w-[120px] object-contain" />
							))}
						</div>
					</div>
				)}

				<div className="scale-75 lg:scale-100 text-xs sm:text-xs lg:text-sm text-center pb-2 sm:pb-3 lg:pb-4 px-2 z-[2]" style={{color: "#6b7280"}}>
					This is a computer-generated document, no signature is required
				</div>
			</div>

			<div className="flex justify-center mt-10">
				<Button icon={<DownloadOutlined />} onClick={handleDownload}>
					Download Certificate
				</Button>
			</div>
		</div>
	);
};

export default DonationCertificateView;
