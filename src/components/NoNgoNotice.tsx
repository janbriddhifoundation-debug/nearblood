import React from "react";
import {Alert} from "antd";

// Shown to a requester when no NGO works near the hospital, so they don't wait for a call that isn't coming
const NoNgoNotice = ({sent = false, className = ""}: {sent?: boolean; className?: string}) => (
	<Alert
		type="warning"
		showIcon
		className={className}
		message="No NGO is working in your requested area yet"
		description={
			<>
				{sent ? "Your request is saved and our team has been told, but no NGO near this hospital can arrange a donor right now." : "You can still send the request. Our team will be told, but no NGO near this hospital can arrange a donor right now."}{" "}
				Please don&apos;t wait for us: ask the hospital&apos;s blood bank, or check blood stock on{" "}
				<a href="https://eraktkosh.mohfw.gov.in/" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
					eRaktKosh
				</a>
				, the government&apos;s blood bank website.
			</>
		}
	/>
);

export default NoNgoNotice;
