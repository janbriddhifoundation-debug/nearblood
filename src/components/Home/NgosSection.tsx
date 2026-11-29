"use client";

import React, {useState} from "react";
import Link from "next/link";
import {Button, Empty, Segmented, Spin} from "antd";
import {AimOutlined, EnvironmentOutlined, TeamOutlined, TrophyFilled} from "@ant-design/icons";
import SectionHeading from "./SectionHeading";
import NgoLogo from "./NgoLogo";
import type {TLeaderboardRow} from "@/services/homeService";

export type TNearbyNgo = {id: string; name: string | null; type: string | null; areas: string | null; logoUrl: string | null; distanceKm: number; activeDonors: number};

interface NgosSectionProps {
	leaderboard: {allTime: TLeaderboardRow[]; thisMonth: TLeaderboardRow[]};
	nearby: {ngos: TNearbyNgo[]; radiusKm: number} | null;
	locating: boolean;
	locationError: string | null;
	onLocate: () => void;
}

const MEDAL_COLORS = ["#D4A017", "#A8A9AD", "#B87333"];

const NgosSection: React.FC<NgosSectionProps> = ({leaderboard, nearby, locating, locationError, onLocate}) => {
	const [period, setPeriod] = useState<"thisMonth" | "allTime">("thisMonth");
	const rows = leaderboard[period].length ? leaderboard[period] : period === "thisMonth" ? leaderboard.allTime : [];
	const showingFallback = period === "thisMonth" && leaderboard.thisMonth.length === 0 && leaderboard.allTime.length > 0;

	return (
		<section id="ngos" className="py-14 sm:py-20 scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading eyebrow="NGOs" title="Verified NGOs working near you" description="Every NGO on NearBlood is checked by our team before it can see requests or manage donors." />

				<div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
					{/* Near you */}
					<div className="lg:col-span-3 rounded-2xl bg-white border border-gray-100 shadow-sm p-5 sm:p-6">
						<div className="flex flex-wrap items-center justify-between gap-3 mb-5">
							<h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
								<EnvironmentOutlined className="!text-brand" /> Near you
							</h3>
							<Button icon={<AimOutlined />} onClick={onLocate} loading={locating}>
								{nearby ? "Update location" : "Use my location"}
							</Button>
						</div>

						<Spin spinning={locating}>
							{!nearby && (
								<div className="rounded-xl bg-gray-50 p-6 text-center text-gray-600">
									{locationError ?? "Share your location to see the NGOs covering your area. It's only used to search, never stored."}
								</div>
							)}
							{nearby && nearby.ngos.length === 0 && <Empty description="No NGO covers your area yet. Know one? Ask them to register on NearBlood." />}
							{nearby && nearby.ngos.length > 0 && (
								<>
									<div className="text-sm text-gray-500 mb-3">Within {nearby.radiusKm} km of you</div>
									<ul className="divide-y divide-gray-100">
										{nearby.ngos.map((ngo) => (
											<li key={ngo.id}>
												<Link href={`/ngos/${ngo.id}`} className="flex items-center gap-4 py-3 -mx-2 px-2 rounded-lg hover:!bg-gray-50 transition-colors">
													<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} />
													<div className="min-w-0 flex-1">
														<div className="font-semibold text-ink truncate">{ngo.name}</div>
														<div className="text-sm text-gray-500 truncate">{ngo.areas}</div>
													</div>
													<div className="text-right text-sm">
														<div className="font-medium text-brand">{ngo.distanceKm} km</div>
														<div className="text-gray-500 flex items-center gap-1 justify-end">
															<TeamOutlined /> {ngo.activeDonors} donors
														</div>
													</div>
												</Link>
											</li>
										))}
									</ul>
								</>
							)}
						</Spin>
					</div>

					{/* Leaderboard */}
					<div className="lg:col-span-2 rounded-2xl bg-white border border-gray-100 shadow-sm p-5 sm:p-6">
						<div className="flex flex-wrap items-center justify-between gap-3 mb-5">
							<h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
								<TrophyFilled className="!text-[#D4A017]" /> Top NGOs
							</h3>
							<Segmented
								size="small"
								value={period}
								onChange={(value) => setPeriod(value as "thisMonth" | "allTime")}
								options={[
									{label: "This month", value: "thisMonth"},
									{label: "All time", value: "allTime"},
								]}
							/>
						</div>
						{showingFallback && <div className="text-xs text-gray-500 mb-3">No donations recorded yet this month. Showing all time.</div>}

						{rows.length === 0 ? (
							<Empty description="Rankings appear once NGOs start fulfilling requests" />
						) : (
							<ol className="space-y-3">
								{rows.slice(0, 7).map((row, index) => (
									<li key={row.id}>
										<Link href={`/ngos/${row.id}`} className="flex items-center gap-3 -mx-2 px-2 py-1 rounded-lg hover:!bg-gray-50 transition-colors">
											<span className="w-7 text-center font-display font-bold" style={{color: MEDAL_COLORS[index] ?? "#9ca3af"}} aria-label={`Rank ${index + 1}`}>
												{index + 1}
											</span>
											<NgoLogo name={row.name} logoUrl={row.logoUrl} size={40} />
											<div className="min-w-0 flex-1">
												<div className="font-medium text-ink truncate">{row.name}</div>
												<div className="text-xs text-gray-500">
													{row.requestsServed} request(s) · {row.activeDonors} donors{row.camps ? ` · ${row.camps} camp(s)` : ""}
												</div>
											</div>
											<div className="text-right">
												<div className="font-display font-bold text-ink">{row.units}</div>
												<div className="text-xs text-gray-500">units</div>
											</div>
										</Link>
									</li>
								))}
							</ol>
						)}
						<div className="mt-4 flex flex-wrap items-center justify-between gap-2">
							<p className="text-xs text-gray-400 !mb-0">Units = certified donations plus units collected at camps.</p>
							<Link href="/ngos" className="text-sm font-semibold">
								All NGOs →
							</Link>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
};

export default NgosSection;
