"use client";

import React, {useMemo, useState} from "react";
import Link from "next/link";
import dayjs from "dayjs";
import {Empty, Input, Select} from "antd";
import {CalendarOutlined, EnvironmentOutlined, SearchOutlined, TeamOutlined} from "@ant-design/icons";
import NgoLogo from "@/components/Home/NgoLogo";
import type {TPublicNgo} from "@/services/publicNgoService";
import {formatNgoType} from "@/data/Ngo";

// Searchable list of verified NGOs, filterable by area
const NgoDirectory = ({ngos}: {ngos: TPublicNgo[]}) => {
	const [search, setSearch] = useState("");
	const [area, setArea] = useState<string | undefined>(undefined);

	const areas = useMemo(() => [...new Set(ngos.flatMap((ngo) => ngo.areas))].sort((a, b) => a.localeCompare(b)), [ngos]);

	const filtered = useMemo(() => {
		const query = search.trim().toLowerCase();
		return ngos.filter((ngo) => (!area || ngo.areas.includes(area)) && (!query || ngo.name.toLowerCase().includes(query) || ngo.areas.some((item) => item.toLowerCase().includes(query))));
	}, [ngos, search, area]);

	return (
		<div>
			<div className="flex flex-col sm:flex-row gap-3 mb-8">
				<Input size="large" allowClear prefix={<SearchOutlined className="!text-gray-400" />} placeholder="Search by NGO name or area" value={search} onChange={(e) => setSearch(e.target.value)} className="sm:max-w-md" aria-label="Search NGOs" />
				<Select size="large" allowClear showSearch placeholder="All areas" value={area} onChange={setArea} options={areas.map((value) => ({value, label: value}))} className="sm:w-64" aria-label="Filter by Area" />
				<div className="sm:ml-auto self-center text-sm text-gray-500">
					{filtered.length} of {ngos.length} NGOs
				</div>
			</div>

			{filtered.length === 0 ? (
				<Empty description={ngos.length ? "No NGO matches your search" : "NGOs will appear here as they're verified"} />
			) : (
				<ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
					{filtered.map((ngo) => (
						<li key={ngo.id}>
							<Link href={`/ngos/${ngo.id}`} className="group block h-full rounded-2xl border border-gray-100 !bg-white p-5 shadow-sm hover:shadow-lg hover:border-red-100 transition !text-inherit">
								<div className="flex items-start gap-4">
									<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} size={56} />
									<div className="min-w-0 flex-1">
										<h2 className="text-lg font-semibold text-ink group-hover:text-brand transition-colors line-clamp-2" title={ngo.name}>{ngo.name}</h2>
										{ngo.type && <div className="text-sm text-gray-500">{formatNgoType(ngo.type)}</div>}
									</div>
								</div>
								<div className="mt-4 flex items-start gap-2 text-sm text-gray-600">
									<EnvironmentOutlined className="mt-1 !text-brand" />
									<span className="line-clamp-2">{ngo.areas.length ? ngo.areas.join(", ") : "Area not listed"}</span>
								</div>
								<div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-500">
									{ngo.activeDonors > 0 ? (
										<span className="flex items-center gap-1.5">
											<TeamOutlined /> {ngo.activeDonors} {ngo.activeDonors === 1 ? "donor" : "donors"}
										</span>
									) : (
										ngo.camps === 0 && <span className="rounded-full bg-brand-soft text-brand px-2.5 py-0.5 text-xs font-semibold">New partner</span>
									)}
									{ngo.camps > 0 && (
										<span className="flex items-center gap-1.5">
											<CalendarOutlined /> {ngo.camps} camps
										</span>
									)}
									{ngo.memberSince && <span>On NearBlood since {dayjs(ngo.memberSince).format("MMM YYYY")}</span>}
								</div>
							</Link>
						</li>
					))}
				</ul>
			)}
		</div>
	);
};

export default NgoDirectory;
