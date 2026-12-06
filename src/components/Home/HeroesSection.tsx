"use client";

import React from "react";
import Link from "next/link";
import {Empty, Tooltip} from "antd";
import {CrownFilled, FireFilled, HeartFilled, StarFilled, TrophyFilled} from "@ant-design/icons";
import SectionHeading from "./SectionHeading";
import NgoLogo from "./NgoLogo";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

type THeroDonor = {id: string; displayName: string; bloodGroup: string | null; ngoName: string | null; donations: number; badge: string};
type THeroNgo = {id: string; name: string; logoUrl: string | null; badge: string; detail: string};

const DONOR_BADGES: Record<string, {icon: React.ReactNode; className: string; hint: string}> = {
	Legend: {icon: <CrownFilled />, className: "bg-amber-100 text-amber-800", hint: "10+ donations"},
	Lifesaver: {icon: <TrophyFilled />, className: "bg-purple-100 text-purple-800", hint: "5+ donations"},
	Hero: {icon: <StarFilled />, className: "bg-blue-100 text-blue-800", hint: "3+ donations"},
	"First drop": {icon: <HeartFilled />, className: "bg-brand-soft text-brand", hint: "Certified donation"},
};

const HeroesSection = ({donors, ngos}: {donors: THeroDonor[]; ngos: THeroNgo[]}) => {
	const joinAs = useJoinAs();
	const donorCta = useJoinCta()("donor");

	return (
		<section id="heroes" className="py-14 sm:py-20 scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading
					eyebrow="Wall of Heroes"
					title="People and NGOs Saving Lives This Season"
					description="Recent donors with a verified donation certificate, and the NGOs leading the way."
				/>

				{donors.length === 0 ? (
					<Empty description="Our first heroes will appear here soon" />
				) : (
					<ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
						{donors.map((donor) => {
							const badge = DONOR_BADGES[donor.badge] ?? DONOR_BADGES["First drop"];
							return (
								<li key={donor.id} className="rounded-2xl border border-gray-100 bg-white p-4 text-center shadow-sm">
									<div className="mx-auto h-14 w-14 rounded-full bg-gradient-to-br from-brand to-[#7a0f19] text-white font-display font-bold text-lg flex items-center justify-center">
										{donor.bloodGroup ?? "?"}
									</div>
									<div className="mt-3 font-semibold text-ink truncate">{donor.displayName}</div>
									<div className="text-xs text-gray-500 truncate">{donor.ngoName ?? " "}</div>
									<Tooltip title={badge.hint}>
										<span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>
											{badge.icon} {donor.badge}
										</span>
									</Tooltip>
									<div className="text-xs text-gray-400 mt-1">
										{donor.donations} donation{donor.donations === 1 ? "" : "s"}
									</div>
								</li>
							);
						})}
					</ul>
				)}

				{ngos.length > 0 && (
					<div className="mt-12">
						<h3 className="font-display text-lg font-semibold text-ink mb-4 flex items-center gap-2">
							<FireFilled className="!text-brand" /> NGOs to know
						</h3>
						<ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
							{ngos.map((ngo) => (
								<li key={ngo.id}>
									<Link
										href={`/ngos/${ngo.id}`}
										className="flex items-center gap-4 rounded-2xl border border-gray-100 !bg-white p-4 shadow-sm hover:shadow-md hover:border-gray-200 transition-all">
										<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} size={52} />
										<div className="min-w-0">
											<div className="font-semibold text-ink truncate">{ngo.name}</div>
											<div className="text-xs text-gray-500">{ngo.detail}</div>
											<span
												className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${ngo.badge === "Top this month" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
												{ngo.badge}
											</span>
										</div>
									</Link>
								</li>
							))}
						</ul>
					</div>
				)}

				{!donorCta.hidden && (
					<div className="mt-10 text-center">
						<button
							type="button"
							onClick={() => joinAs("donor")}
							className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark transition-colors">
							<HeartFilled /> {donorCta.isDefault ? "Become the Next Hero" : donorCta.label}
						</button>
					</div>
				)}
			</div>
		</section>
	);
};

export default HeroesSection;
