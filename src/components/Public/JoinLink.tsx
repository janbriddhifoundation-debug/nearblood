"use client";

import React from "react";
import Link from "next/link";
import {TJoinTarget, useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

type TJoinLinkProps = {
	target: TJoinTarget;
	href: string; // where signed-out visitors go (the landing page)
	label: string; // signed-out wording
	className?: string;
	fallbackLabel?: string; // shown (linking to href) when the action doesn't apply to this account; without it the link is hidden
	// Plain props (not a render function) so server pages can pass them to this client component
	labelClassName?: string; // wraps the label in a div with these classes
	labelSuffix?: string; // e.g. " →"
	children?: React.ReactNode; // content shown before the label (e.g. a card heading)
};

// Join link for server-rendered public pages. Signed-in accounts get their own next step
// ("Go to Donor Dashboard", "Check NGO Application") instead of "Register" links that no longer apply.
const JoinLink = ({target, href, label, className, fallbackLabel, labelClassName, labelSuffix = "", children}: TJoinLinkProps) => {
	const renderLabel = (text: string) => (labelClassName ? <div className={labelClassName}>{text}{labelSuffix}</div> : <>{text}{labelSuffix}</>);
	const joinAs = useJoinAs();
	const cta = useJoinCta()(target);

	if (cta.isDefault) {
		return (
			<Link href={href} className={className}>
				{children}
				{renderLabel(label)}
			</Link>
		);
	}
	if (cta.hidden) {
		if (!fallbackLabel) return null;
		return (
			<Link href={href} className={className}>
				{children}
				{renderLabel(fallbackLabel)}
			</Link>
		);
	}
	return (
		<button type="button" onClick={() => joinAs(target)} className={`${className ?? ""} text-left cursor-pointer`}>
			{children}
			{renderLabel(cta.label)}
		</button>
	);
};

// Renders its children only when the join action applies to the visitor (always for signed-out visitors)
export const JoinOnly = ({target, children}: {target: TJoinTarget; children: React.ReactNode}) => {
	const cta = useJoinCta()(target);
	return cta.hidden ? null : <>{children}</>;
};

export default JoinLink;
