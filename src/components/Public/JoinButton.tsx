"use client";

import React from "react";
import {Button} from "antd";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

// Sign-in-aware CTA for server-rendered public pages: says "Go to dashboard" etc. for signed-in accounts and hides when it doesn't apply
const JoinButton = ({target, label, variant = "primary"}: {target: "donor" | "ngo" | "company"; label: string; variant?: "primary" | "light"}) => {
	const joinAs = useJoinAs();
	const cta = useJoinCta()(target);
	if (cta.hidden) return null;
	const className = variant === "primary" ? "!h-12 !px-7 !font-semibold" : "!h-12 !px-7 !font-semibold !bg-white !border-white !text-brand hover:!bg-gray-100";
	return (
		<Button type={variant === "primary" ? "primary" : "default"} size="large" className={className} onClick={() => joinAs(target)}>
			{cta.isDefault ? label : cta.label}
		</Button>
	);
};

export default JoinButton;
