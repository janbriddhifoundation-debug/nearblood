"use client";

import React, {useEffect} from "react";
import {Tooltip} from "antd";
import {AimOutlined, EnvironmentFilled, LoadingOutlined} from "@ant-design/icons";
import {useLocationStore} from "@/stores/useLocationStore";

// Top-bar location chip: asks for location when the page loads, shows the visitor's town, click to update
const LocationButton = ({compact = false}: {compact?: boolean}) => {
	const {status, place, error, locate, autoLocate} = useLocationStore();

	useEffect(() => {
		autoLocate();
	}, [autoLocate]);

	const label = status === "locating" ? "Locating…" : status === "ready" ? (place ?? "Near You") : status === "denied" ? "Location Off" : "Use My Location";
	const tip = status === "ready" ? "Showing NGOs and camps near you. Click to update." : status === "denied" || status === "error" || status === "unavailable" ? error ?? "Turn on location to see NGOs and camps near you." : "Show NGOs and camps near you";

	return (
		<Tooltip title={tip}>
			<button
				type="button"
				onClick={locate}
				aria-label={tip}
				className={`inline-flex items-center gap-1.5 rounded-full border px-3 h-9 text-sm font-medium transition-colors cursor-pointer max-w-[180px] ${
					status === "ready" ? "border-brand-soft bg-brand-soft text-brand hover:border-brand" : "border-gray-200 bg-white text-gray-700 hover:border-brand hover:text-brand"
				}`}>
				{status === "locating" ? <LoadingOutlined /> : status === "ready" ? <EnvironmentFilled /> : <AimOutlined />}
				<span className={`truncate ${compact ? "hidden sm:inline" : ""}`}>{label}</span>
			</button>
		</Tooltip>
	);
};

export default LocationButton;
