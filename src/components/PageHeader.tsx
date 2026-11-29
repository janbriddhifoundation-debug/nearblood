import React from "react";

interface PageHeaderProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	actions?: React.ReactNode; // buttons on the right (stack below the title on phones)
	className?: string;
}

// Title block at the top of every dashboard page
const PageHeader: React.FC<PageHeaderProps> = ({title, description, actions, className = ""}) => (
	<div className={`flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6 ${className}`}>
		<div className="min-w-0">
			<h1 className="text-2xl font-semibold tracking-tight text-ink m-0">{title}</h1>
			{description && <p className="text-sm text-gray-500 mt-1 mb-0 max-w-3xl">{description}</p>}
		</div>
		{actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
	</div>
);

export default PageHeader;
