"use client";

import dynamic from "next/dynamic";
import {Spin} from "antd";
import type {TMapPoint} from "@/components/Home/PresenceMap";

// Client-only wrapper so server pages can show the Leaflet map
const PresenceMap = dynamic(() => import("@/components/Home/PresenceMap"), {
	ssr: false,
	loading: () => (
		<div className="h-full w-full rounded-2xl bg-gray-100 flex items-center justify-center">
			<Spin />
		</div>
	),
});

const AreasMap = ({points}: {points: TMapPoint[]}) => <PresenceMap points={points} />;

export default AreasMap;
