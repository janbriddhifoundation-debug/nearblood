"use client";

import React, {useState} from "react";
import {DownOutlined} from "@ant-design/icons";
import {BenefitGrid, TBenefit} from "@/components/Public/Benefits";

// Landing pages: phones see the first few benefits and can open the rest; larger screens always see all of them
const CollapsibleBenefitGrid = ({benefits, mobileLimit = 4}: {benefits: TBenefit[]; mobileLimit?: number}) => {
	const [expanded, setExpanded] = useState(false);
	const collapsible = benefits.length > mobileLimit;
	return (
		<>
			<BenefitGrid benefits={benefits} mobileLimit={collapsible && !expanded ? mobileLimit : undefined} />
			{collapsible && !expanded && (
				<button type="button" onClick={() => setExpanded(true)} className="sm:hidden mt-4 w-full rounded-xl border border-gray-200 bg-white py-3 text-sm font-semibold text-brand cursor-pointer">
					See all {benefits.length} benefits <DownOutlined className="text-xs" />
				</button>
			)}
		</>
	);
};

export default CollapsibleBenefitGrid;
