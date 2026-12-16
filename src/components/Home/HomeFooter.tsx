"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {FacebookFilled, InstagramOutlined, MailOutlined, PhoneOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {SOCIAL_LINKS} from "@/data/Seo";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

const HomeFooter = ({supportEmail, supportPhone}: {supportEmail: string; supportPhone: string}) => {
	const joinAs = useJoinAs();
	const joinCta = useJoinCta();
	const donorCta = joinCta("donor");
	const ngoCta = joinCta("ngo");
	const year = new Date().getFullYear();

	const linkClass = "text-sm !text-gray-400 hover:!text-white transition-colors text-left";

	return (
		<footer className="bg-night text-gray-400">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
					<div className="lg:col-span-1">
						<Image src={BRAND_ASSETS.logoOnDark} alt="NearBlood" width={411} height={100} className="w-[160px] h-auto" />
						<p className="mt-4 text-sm leading-relaxed">Connecting patients with verified NGOs and blood donors near them. Every drop traceable, every donor recognised.</p>
						<p className="mt-4 text-sm text-gray-300">
							An Initiative of <span className="font-semibold text-white">Jan Briddhi Foundation</span>
						</p>
						<div className="mt-5 flex gap-3">
							{SOCIAL_LINKS.map((link) => (
								<a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`NearBlood on ${link.name}`} className="h-9 w-9 rounded-full !bg-white/10 hover:!bg-brand !text-white inline-flex items-center justify-center text-lg transition-colors">
									{link.name === "Instagram" ? <InstagramOutlined /> : <FacebookFilled />}
								</a>
							))}
						</div>
					</div>

					<div>
						<div className="font-semibold text-white mb-4">Get Involved</div>
						<ul className="space-y-3">
							{!donorCta.hidden && (
								<li>
									<button type="button" className={`${linkClass} cursor-pointer`} onClick={() => joinAs("donor")}>
										{donorCta.label}
									</button>
								</li>
							)}
							{!ngoCta.hidden && (
								<li>
									<button type="button" className={`${linkClass} cursor-pointer`} onClick={() => joinAs("ngo")}>
										{ngoCta.label}
									</button>
								</li>
							)}
							<li>
								<Link href="/ngos" className={linkClass}>
									Find an NGO
								</Link>
							</li>
						</ul>
					</div>

					<div>
						<div className="font-semibold text-white mb-4">Learn</div>
						<ul className="space-y-3">
							<li>
								<Link href="/about" className={linkClass}>
									About NearBlood
								</Link>
							</li>
							<li>
								<Link href="/for-ngos" className={linkClass}>
									For NGOs
								</Link>
							</li>
							<li>
								<Link href="/for-companies" className={linkClass}>
									For Companies
								</Link>
							</li>
							<li>
								<Link href="/for-donors" className={linkClass}>
									For Donors
								</Link>
							</li>
							<li>
								<Link href="/#verify" className={linkClass}>
									Verify a Certificate
								</Link>
							</li>
							<li>
								<Link href="/#faq" className={linkClass}>
									FAQ
								</Link>
							</li>
						</ul>
					</div>

					<div>
						<div className="font-semibold text-white mb-4">Contact</div>
						<ul className="space-y-3 text-sm">
							{supportEmail && (
								<li>
									<a href={`mailto:${supportEmail}`} className={`${linkClass} inline-flex items-center gap-2`}>
										<MailOutlined /> {supportEmail}
									</a>
								</li>
							)}
							{supportPhone && (
								<li>
									<a href={`tel:${supportPhone.replace(/\s/g, "")}`} className={`${linkClass} inline-flex items-center gap-2`}>
										<PhoneOutlined /> {supportPhone}
									</a>
								</li>
							)}
							<li className="text-gray-500">Signed-in users can raise a ticket from Help &amp; Support.</li>
						</ul>
					</div>
				</div>

				<div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 text-xs text-gray-500">
					<span>© {year} NearBlood. All Rights Reserved.</span>
					<span className="flex flex-wrap gap-x-5 gap-y-1">
						<Link href="/privacy" className="!text-gray-500 hover:!text-white">
							Privacy Policy
						</Link>
						<Link href="/terms" className="!text-gray-500 hover:!text-white">
							Terms of Use
						</Link>
						<Link href="/refund-policy" className="!text-gray-500 hover:!text-white">
							Refund Policy
						</Link>
						<Link href="/contact" className="!text-gray-500 hover:!text-white">
							Contact Us
						</Link>
					</span>
				</div>
			</div>
		</footer>
	);
};

export default HomeFooter;
