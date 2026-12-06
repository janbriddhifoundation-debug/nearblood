import React from "react";
import {Tag} from "antd";

const URGENCY_COLORS: Record<string, string> = {high: "red", urgent: "red", medium: "orange", low: "green", normal: "default"};

// Request urgency as a coloured tag with a capitalised label ("High", "Medium", "Low")
const UrgencyTag = ({urgency}: {urgency?: string | null}) => {
	if (!urgency) return <span className="text-gray-400">-</span>;
	const key = urgency.toLowerCase();
	return (
		<Tag color={URGENCY_COLORS[key] ?? "default"} className="!m-0">
			{key.charAt(0).toUpperCase() + key.slice(1)}
		</Tag>
	);
};

export default UrgencyTag;
