import UserRequestView from "@/views/UserRequestView";
import React from "react";

// ?ngo=<id>: opened from that NGO's own request link
const Page = async ({searchParams}: {searchParams: Promise<{ngo?: string | string[]}>}) => {
	const {ngo} = await searchParams;
	const ngoId = typeof ngo === "string" && ngo ? ngo : null;
	return (
		<div className="dashboard-page">
			<UserRequestView key={ngoId ?? "area"} ngoId={ngoId} />
		</div>
	);
};

export default Page;
