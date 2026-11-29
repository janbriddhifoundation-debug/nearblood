"use client";

import React, {useState} from "react";
import {useRouter} from "next/navigation";
import {Button, Input} from "antd";
import {SafetyCertificateOutlined} from "@ant-design/icons";
import SectionHeading from "./SectionHeading";

type TSupporter = {id: string; name: string; logoUrl: string | null; websiteUrl: string | null};

const VerifyAndSupportersSection = ({supporters}: {supporters: TSupporter[]}) => {
	const router = useRouter();
	const [certificateNumber, setCertificateNumber] = useState("");

	const verify = () => {
		const value = certificateNumber.trim().toUpperCase();
		if (value) router.push(`/view-certificate/${encodeURIComponent(value)}`);
	};

	return (
		<section id="verify" className="py-16 sm:py-24 bg-white scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="rounded-3xl bg-brand-soft p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
					<div>
						<div className="h-12 w-12 rounded-full bg-white flex items-center justify-center text-xl !text-brand mb-4">
							<SafetyCertificateOutlined />
						</div>
						<h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">Verify a donation certificate</h2>
						<p className="mt-3 text-gray-700">Every NearBlood certificate has a unique number and QR code. Enter the number to check it&apos;s genuine and hasn&apos;t been revoked.</p>
					</div>
					<form
						className="flex flex-col sm:flex-row gap-3"
						onSubmit={(e) => {
							e.preventDefault();
							verify();
						}}>
						<label htmlFor="certificate-number" className="sr-only">
							Certificate number
						</label>
						<Input id="certificate-number" size="large" placeholder="e.g. NB202611AA00" value={certificateNumber} onChange={(e) => setCertificateNumber(e.target.value)} className="!h-12" />
						<Button type="primary" size="large" htmlType="submit" className="!h-12 !px-8 !font-semibold" disabled={!certificateNumber.trim()}>
							Verify
						</Button>
					</form>
				</div>

				{supporters.length > 0 && (
					<div className="mt-16">
						<SectionHeading eyebrow="Supported by" title="Organisations backing NearBlood" />
						<ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
							{supporters
								.filter((supporter) => !!supporter.logoUrl)
								.map((supporter) => {
									const logo = (
										// eslint-disable-next-line @next/next/no-img-element
										<img src={supporter.logoUrl!} alt={supporter.name} className="h-10 sm:h-12 max-w-[160px] object-contain grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition" />
									);
									return (
										<li key={supporter.id}>
											{supporter.websiteUrl ? (
												<a href={supporter.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={supporter.name}>
													{logo}
												</a>
											) : (
												logo
											)}
										</li>
									);
								})}
						</ul>
					</div>
				)}
			</div>
		</section>
	);
};

export default VerifyAndSupportersSection;
