import React from "react";

interface NgoTermsContentProps {
	platformFeePercent: number;
	version: string;
}

// NGO partner terms shown at sign-up and on the Donations page.
// DRAFT for legal review: the operator should have this checked by a lawyer/CA before going live.
const NgoTermsContent: React.FC<NgoTermsContentProps> = ({platformFeePercent, version}) => {
	const ngoShare = 100 - platformFeePercent;

	return (
		<div className="text-sm text-gray-700 space-y-3 leading-relaxed">
			<div className="text-xs text-gray-500">NearBlood NGO partner terms · version {version}</div>
			<p>
				<strong>1. Verified information.</strong> You confirm that your organisation&apos;s registration documents, contact details, covered regions and bank details are true, and you will keep them up to date.
			</p>
			<p>
				<strong>2. Handling requests and donors.</strong> You will respond to blood requests in good faith, only assign donors who are eligible and have agreed to donate, protect donors&apos; and patients&apos; personal information, and upload only genuine donation proofs.
			</p>
			<p>
				<strong>3. Donations through NearBlood.</strong> After a request you fulfilled is closed, the requester may choose to donate to your organisation through NearBlood&apos;s payment gateway. NearBlood collects the donation and keeps a platform fee of <strong>{platformFeePercent}%</strong> of the amount the requester chose to donate. Your organisation receives the remaining <strong>{ngoShare}%</strong>. Payment gateway charges are paid by the requester and do not reduce your share.
			</p>
			<p>
				<strong>4. Payouts.</strong> NearBlood pays your share to your verified bank account on a weekly or monthly cycle, with a bank reference (UTR) you can see on your Donations page. Donations that are refunded or charged back before payout are not paid out; if one is reversed after payout, it may be adjusted against your next payout.
			</p>
			<p>
				<strong>5. Your responsibilities.</strong> You are responsible for using donations for your blood-donation work, keeping your own accounts, and issuing any tax receipts (such as 80G) under your own registration. You must not accept foreign contributions through NearBlood unless your organisation is registered under the FCRA.
			</p>
			<p>
				<strong>6. Suspension.</strong> NearBlood may pause donations or payouts, or suspend your account, if information is false, proofs are not genuine, or these terms are broken.
			</p>
			<p>
				<strong>7. Changes.</strong> NearBlood may update these terms. You will be asked to accept the new version before receiving further donations.
			</p>
		</div>
	);
};

export default NgoTermsContent;
