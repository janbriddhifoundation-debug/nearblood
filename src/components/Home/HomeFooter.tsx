"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {MailOutlined, PhoneOutlined} from "@ant-design/icons";
import {BRAND_ASSETS} from "@/data/Brand";
import {useJoinAs} from "@/hooks/useJoinAs";

const HomeFooter = ({supportEmail, supportPhone}: {supportEmail: string; supportPhone: string}) => {
	const joinAs = useJoinAs();
	const year = new Date().getFullYear();

	const linkClass = "text-sm !text-gray-400 hover:!text-white transition-colors text-left";

	return (
		<footer className="bg-night text-gray-400">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
					<div className="lg:col-span-1">
						<Image src={BRAND_ASSETS.logoOnDark} alt="NearBlood" width={411} height={100} className="w-[160px] h-auto" />
						<p className="mt-4 text-sm leading-relaxed">Connecting patients with verified NGOs and blood donors near them. Every drop traceable, every donor recognised.</p>
					</div>

					<div>
						<div className="font-semibold text-white mb-4">Get involved</div>
						<ul className="space-y-3">
							<li>
								<button type="button" className={linkClass} onClick={() => joinAs("donor")}>
									Register as a donor
								</button>
							</li>
							<li>
								<button type="button" className={linkClass} onClick={() => joinAs("ngo")}>
									Register your NGO
								</button>
							</li>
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
								<Link href="/for-donors" className={linkClass}>
									For donors
								</Link>
							</li>
							<li>
								<Link href="/#verify" className={linkClass}>
									Verify a certificate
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
							<li className="text-gray-500">Signed-in users can raise a ticket from Help &amp; support.</li>
						</ul>
					</div>
				</div>

				<div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 text-xs text-gray-500">
					<span>© {year} NearBlood. All rights reserved.</span>
					<span className="flex flex-wrap gap-x-5 gap-y-1">
						<Link href="/privacy" className="!text-gray-500 hover:!text-white">
							Privacy policy
						</Link>
						<Link href="/terms" className="!text-gray-500 hover:!text-white">
							Terms of use
						</Link>
						<Link href="/refund-policy" className="!text-gray-500 hover:!text-white">
							Refund policy
						</Link>
						<Link href="/contact" className="!text-gray-500 hover:!text-white">
							Contact us
						</Link>
					</span>
				</div>
			</div>
		</footer>
	);
};

export default HomeFooter;
