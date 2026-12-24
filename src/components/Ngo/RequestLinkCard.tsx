"use client";

import React from "react";
import ShareLinkCard from "@/components/Ngo/ShareLinkCard";
import {useMyNgo} from "@/hooks/useMyNgo";
import {getNgoRequestPath} from "@/utils/requestLink";

// Shareable link + QR code for people who need blood: their request comes straight to this NGO (lands on /request/<id>)
const RequestLinkCard = () => {
	const {organisationId, name} = useMyNgo();
	if (!organisationId) return null;

	return (
		<ShareLinkCard
			title="Your blood request link"
			description={
				<>
					Share this link with anyone who needs blood. Requests sent through it come <strong>only to your NGO</strong>, from any hospital, and are marked <strong>Sent to you</strong> below.
				</>
			}
			path={getNgoRequestPath(organisationId)}
			shareTitle={`Request blood from ${name}`}
			shareMessage={`Need blood for a patient? Send your request to ${name} on NearBlood:`}
			qrFilename="nearblood-blood-request-qr.png"
		/>
	);
};

export default RequestLinkCard;
