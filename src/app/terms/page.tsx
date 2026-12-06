import type {Metadata} from "next";
import Link from "next/link";
import PublicShell from "@/components/Public/PublicShell";
import LegalPage, {TLegalSection} from "@/components/Public/LegalPage";
import {getPublicSettings} from "@/services/settingsService";
import {OPERATOR} from "@/data/Operator";

// NOTE for the operator: have these terms reviewed by a lawyer before launch.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Terms of Use",
	description: "The terms for using NearBlood as a patient's family, a blood donor or an NGO.",
	alternates: {canonical: "/terms"},
};

export default async function TermsPage() {
	let contactEmail = "";
	try {
		contactEmail = (await getPublicSettings()).supportEmail;
	} catch {
		// Falls back to the in-app support route
	}
	const contact = contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : <>Help &amp; support in your dashboard</>;

	const sections: TLegalSection[] = [
		{
			id: "agreement",
			title: "Agreeing to These Terms",
			content: (
				<p>
					NearBlood is an initiative of {OPERATOR.name}, {OPERATOR.address} (&quot;we&quot;, &quot;us&quot;). By creating an account or using NearBlood you agree to these terms, our <Link href="/privacy">privacy policy</Link> and our{" "}
						<Link href="/refund-policy">cancellation &amp; refund policy</Link>. NGOs also agree to the NGO partner terms shown when they register.
				</p>
			),
		},
		{
			id: "what-we-are",
			title: "What NearBlood Is",
			content: (
				<p>
					NearBlood is a platform that helps people who need blood reach verified NGOs and voluntary donors. We are not a blood bank, hospital or medical provider. We don&apos;t collect, test, store or supply blood. Whether a person can donate, and whether blood is suitable for a patient, is decided only by licensed blood banks and doctors.
				</p>
			),
		},
		{
			id: "no-guarantee",
			title: "No Guarantee of Blood",
			content: <p>We and our NGO partners try to help every request, but we cannot promise that donors will be found, or found in time. In an emergency, always contact the hospital and nearby blood banks directly as well.</p>,
		},
		{
			id: "accounts",
			title: "Your Account",
			content: (
				<ul>
					<li>You must be 18 or older and sign in with your own Google account.</li>
					<li>Information you give must be true and kept up to date. Don&apos;t create requests, donor profiles or NGOs for anyone without their permission.</li>
					<li>You are responsible for activity on your account. Tell us at once if you think it has been misused.</li>
				</ul>
			),
		},
		{
			id: "requesters",
			title: "If You Request Blood",
			content: (
				<ul>
					<li>Only request blood that a doctor has asked for, for a real patient.</li>
					<li>Upload genuine proof after the donation. False proof may lead to suspension and certificates being revoked.</li>
					<li>Never offer or ask for payment to a donor. Selling or buying blood is illegal in India.</li>
				</ul>
			),
		},
		{
			id: "donors",
			title: "If You Donate Blood",
			content: (
				<ul>
					<li>Donation is voluntary and unpaid. You can say no to any request, or pause your availability, at any time.</li>
					<li>Be honest with the blood bank about your health. Follow their screening and the gap between donations.</li>
					<li>Certificates confirm a donation recorded by an NGO. They are not medical documents.</li>
				</ul>
			),
		},
		{
			id: "ngos",
			title: "If You Represent an NGO",
			content: <p>NGOs must keep their registration details true, protect donors&apos; and patients&apos; information, use NearBlood only for blood-donation work, and follow the NGO partner terms, including how donations and payouts work.</p>,
		},
		{
			id: "donations",
			title: "Donations to NGOs",
			content: (
				<ul>
					<li>After a request is fulfilled, you may choose to donate to an NGO that helped. Donations are always optional and do not affect any future request.</li>
					<li>The amount you pay includes the donation and a payment processing charge shown before you pay. Payments are processed by Razorpay or CCAvenue.</li>
					<li>NearBlood collects the donation and pays it to the NGO under the NGO partner terms. The receipt you get is a payment receipt, not a tax receipt; ask the NGO for an 80G receipt if they are eligible.</li>
					<li>
						If a payment fails, any amount debited is reversed by your bank. If you were charged twice or paid by mistake, contact us within 7 days. See the <Link href="/refund-policy">cancellation &amp; refund policy</Link>.
					</li>
				</ul>
			),
		},
		{
			id: "acceptable-use",
			title: "Things You Must Not Do",
			content: (
				<ul>
					<li>Post false, misleading, abusive or unlawful content, or impersonate anyone.</li>
					<li>Use donor or patient details for anything other than arranging blood donation, including marketing.</li>
					<li>Try to access data or accounts that aren&apos;t yours, disrupt the service, or scrape it.</li>
				</ul>
			),
		},
		{
			id: "suspension",
			title: "Suspension and Closing Accounts",
			content: <p>We may suspend or close accounts, remove content, or revoke certificates if these terms are broken or to protect patients, donors or NGOs. You can stop using NearBlood at any time and ask us to delete your account.</p>,
		},
		{
			id: "liability",
			title: "Liability",
			content: (
				<p>
					NearBlood is provided &quot;as is&quot;. To the extent the law allows, we are not responsible for medical outcomes, for the acts of donors, NGOs, hospitals or blood banks, or for losses caused by delays or service interruptions. Nothing in these terms limits liability that cannot be limited under Indian law.
				</p>
			),
		},
		{
			id: "law",
			title: "Law, Changes and Contact",
			content: (
				<p>
					These terms are governed by the laws of India. We may update them and will show the new date at the top; continuing to use NearBlood means you accept the updated terms. Questions: {contact}.
				</p>
			),
		},
	];

	return (
		<PublicShell>
			<LegalPage title="Terms of Use" intro="The ground rules for patients' families, donors and NGOs using NearBlood." updated="29 November 2026" sections={sections} />
		</PublicShell>
	);
}
