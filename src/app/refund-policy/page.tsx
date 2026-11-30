import type {Metadata} from "next";
import Link from "next/link";
import PublicShell from "@/components/Public/PublicShell";
import LegalPage, {TLegalSection} from "@/components/Public/LegalPage";
import {OPERATOR} from "@/data/Operator";

// NOTE for the operator: keep this in line with the payment gateway settings and the NGO partner terms.

export const metadata: Metadata = {
	title: "Cancellation & refund policy",
	description: "How cancellations and refunds work for donations made to NGOs through NearBlood.",
	alternates: {canonical: "/refund-policy"},
};

export default function RefundPolicyPage() {
	const contact = <a href={`mailto:${OPERATOR.supportEmail}`}>{OPERATOR.supportEmail}</a>;

	const sections: TLegalSection[] = [
		{
			id: "scope",
			title: "What this policy covers",
			content: (
				<p>
					NearBlood is an initiative of {OPERATOR.name}, {OPERATOR.address}. Using NearBlood to find blood donors is free. The only payments on NearBlood are voluntary thank-you donations that a requester may choose to make to an NGO after their blood request is fulfilled. This policy explains when those
					donations can be cancelled or refunded.
				</p>
			),
		},
		{
			id: "nothing-sold",
			title: "No goods or services are sold",
			content: <p>Donations are not a payment for blood, donors or any service, and nothing is shipped. Blood is never bought or sold on NearBlood. Making or not making a donation never affects any request.</p>,
		},
		{
			id: "cancellation",
			title: "Cancelling a donation",
			content: (
				<ul>
					<li>You can cancel at any time before you complete the payment, by closing the payment window or choosing Cancel.</li>
					<li>Once a payment is successful it can&apos;t be cancelled, but you can ask for a refund in the cases below.</li>
				</ul>
			),
		},
		{
			id: "refunds",
			title: "When we refund",
			content: (
				<ul>
					<li>
						<strong>Charged twice, or a wrong amount</strong> because of a technical error: we refund the extra amount in full.
					</li>
					<li>
						<strong>Paid by mistake</strong> (for example to the wrong NGO): tell us within 7 days of the payment and, if the donation hasn&apos;t been paid out to the NGO yet, we refund it in full.
					</li>
					<li>
						<strong>Failed payment but money was debited:</strong> this is reversed automatically by your bank or the payment gateway, usually within 5–7 working days. If it isn&apos;t, write to us.
					</li>
					<li>The payment processing charge shown before you pay is refunded together with the donation whenever a refund is due to our error.</li>
				</ul>
			),
		},
		{
			id: "how",
			title: "How to ask for a refund",
			content: (
				<p>
					Email {contact} from the email address on your NearBlood account, with the payment ID from your receipt (also under <strong>My donations</strong> in your dashboard) and the reason. You can also raise a ticket from Help &amp; support in your dashboard. We reply within 2 working days.
				</p>
			),
		},
		{
			id: "timeline",
			title: "When you get your money",
			content: <p>Approved refunds go back to the original payment method (card, UPI, net banking or wallet). They are started within 2 working days of approval and usually reach your account within 5–7 working days, depending on your bank.</p>,
		},
		{
			id: "contact",
			title: "Contact",
			content: (
				<p>
					{OPERATOR.name}, {OPERATOR.address}. Email {contact}, phone <a href={OPERATOR.phoneHref}>{OPERATOR.phone}</a>. See also our <Link href="/terms">terms of use</Link>.
				</p>
			),
		},
	];

	return (
		<PublicShell>
			<LegalPage title="Cancellation & refund policy" intro="Donations on NearBlood are voluntary. Here's when they can be cancelled or refunded, and how." updated="30 November 2026" sections={sections} />
		</PublicShell>
	);
}
