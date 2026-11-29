import React from "react";
import Link from "next/link";
import {Card} from "antd";

interface StatCardProps {
	icon: React.ReactNode;
	title: string;
	value: React.ReactNode;
	hint?: React.ReactNode;
	href?: string;
}

// Dashboard number tile: red icon circle, label, big value, optional hint. Clickable when href is given.
const StatCard: React.FC<StatCardProps> = ({icon, title, value, hint, href}) => {
	const card = (
		<Card className={`h-full !rounded-xl !border-gray-200 !shadow-none ${href ? "hover:!border-brand hover:!shadow-sm transition-all" : ""}`} styles={{body: {padding: 20}}}>
			<div className="flex items-start gap-4">
				<div className="flex-none h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center text-lg !text-brand">{icon}</div>
				<div className="min-w-0">
					<div className="text-sm text-gray-500">{title}</div>
					<div className="text-2xl md:text-3xl font-semibold font-display text-ink mt-0.5 truncate">{value}</div>
					{hint && <div className="text-xs text-gray-500 mt-1">{hint}</div>}
				</div>
			</div>
		</Card>
	);

	return href ? (
		<Link href={href} className="block h-full">
			{card}
		</Link>
	) : (
		card
	);
};

export default StatCard;
