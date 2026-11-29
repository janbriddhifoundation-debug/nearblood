"use client";

import React from "react";
import {Button} from "antd";
import {useJoinAs} from "@/hooks/useJoinAs";

// Sign-in-aware CTA for server-rendered public pages
const JoinButton = ({target, label, variant = "primary"}: {target: "donor" | "ngo"; label: string; variant?: "primary" | "light"}) => {
	const joinAs = useJoinAs();
	const className = variant === "primary" ? "!h-12 !px-7 !font-semibold" : "!h-12 !px-7 !font-semibold !bg-white !border-white !text-brand hover:!bg-gray-100";
	return (
		<Button type={variant === "primary" ? "primary" : "default"} size="large" className={className} onClick={() => joinAs(target)}>
			{label}
		</Button>
	);
};

export default JoinButton;
