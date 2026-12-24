"use client";

import React from "react";
import ShareLinkCard from "@/components/Ngo/ShareLinkCard";
import {useMyNgo} from "@/hooks/useMyNgo";
import {getJoinNgoPath} from "@/utils/joinNgo";

// Shareable link + QR code people can use to sign up as donors under this NGO (lands on /join/<id>)
const InviteDonorsCard = () => {
	const {organisationId, name} = useMyNgo();
	if (!organisationId) return null;

	return (
		<ShareLinkCard
			title="Invite people to join as your donors"
			description={
				<>
					Share this link in your WhatsApp groups, social media or at camps. People who sign up through it are added to your <strong>Pending approval</strong> list.
				</>
			}
			path={getJoinNgoPath(organisationId)}
			shareTitle={`Join ${name} on NearBlood`}
			shareMessage={`Join ${name} as a blood donor on NearBlood. We'll contact you only when a patient near you needs your blood group. Register here:`}
			qrFilename="nearblood-donor-signup-qr.png"
		/>
	);
};

export default InviteDonorsCard;
