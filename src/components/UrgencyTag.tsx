import React from "react";
import {Tag} from "antd";

const URGENCY_COLORS: Record<string, string> = {high: "red", urgent: "red", medium: "orange", low: "green", normal: "default"};
// Plain words instead of high / medium / low (same wording as the request form)
const URGENCY_LABELS: Record<string, string> = {high: "Emergency", urgent: "Emergency", medium: "Soon", low: "Planned", normal: "Planned"};

// Request urgency as a coloured tag ("Emergency", "Soon", "Planned")
const UrgencyTag = ({urgency}: {urgency?: string | null}) => {
	if (!urgency) return <span className="text-gray-400">-</span>;
	const key = urgency.toLowerCase();
	return (
		<Tag color={URGENCY_COLORS[key] ?? "default"} className="!m-0">
			{URGENCY_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1)}
		</Tag>
	);
};

export default UrgencyTag;
