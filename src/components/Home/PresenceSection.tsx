"use client";

import React, {useMemo} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {Spin} from "antd";
import SectionHeading from "./SectionHeading";
import type {TMapPoint} from "./PresenceMap";

const PresenceMap = dynamic(() => import("./PresenceMap"), {
	ssr: false,
	loading: () => (
		<div className="h-full w-full rounded-2xl bg-gray-100 flex items-center justify-center">
			<Spin />
		</div>
	),
});

const PresenceSection = ({points, ngoCount}: {points: TMapPoint[]; ngoCount: number}) => {
	// Most-covered areas, by number of NGOs working there
	const topAreas = useMemo(() => {
		const byArea = new Map<string, Set<string>>();
		for (const point of points) {
			const area = point.area.split(",")[0].trim() || "Unknown";
			byArea.set(area, (byArea.get(area) ?? new Set()).add(point.ngoId));
		}
		return [...byArea.entries()].map(([area, ngos]) => ({area, ngos: ngos.size})).sort((a, b) => b.ngos - a.ngos).slice(0, 8);
	}, [points]);

	return (
		<section id="presence" className="py-14 sm:py-20 scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading eyebrow="Our Presence" title="Where NearBlood NGOs Are Working" description="Each pin is an area a verified NGO covers. The blue dot is you, when location is on." />

				<div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
					<div className="lg:col-span-3 h-[340px] sm:h-[440px] rounded-2xl border border-gray-200 overflow-hidden bg-white">
						<PresenceMap points={points} />
					</div>

					<div className="rounded-2xl bg-white border border-gray-200 p-6 flex flex-col">
						<div className="font-display text-4xl font-bold text-ink">{ngoCount}</div>
						<div className="text-gray-500 mb-6">verified NGO{ngoCount === 1 ? "" : "s"}</div>
						<div className="text-sm font-semibold text-ink mb-3">Top areas</div>
						{topAreas.length === 0 ? (
							<p className="text-sm text-gray-500">Areas appear here as NGOs join.</p>
						) : (
							<ul className="space-y-2">
								{topAreas.map((item) => (
									<li key={item.area} className="flex items-center justify-between text-sm">
										<span className="flex items-center gap-2 text-gray-700">
											<span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden /> {item.area}
										</span>
										<span className="text-gray-500">
											{item.ngos} NGO{item.ngos > 1 ? "s" : ""}
										</span>
									</li>
								))}
							</ul>
						)}
						<Link href="/ngos" className="mt-auto pt-6 text-sm font-semibold">
							Browse All NGOs →
						</Link>
					</div>
				</div>
			</div>
		</section>
	);
};

export default PresenceSection;
