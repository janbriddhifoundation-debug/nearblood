import type {Metadata} from "next";
import PublicShell from "@/components/Public/PublicShell";
import LegalPage, {TLegalSection} from "@/components/Public/LegalPage";
import {getPublicSettings} from "@/services/settingsService";
import {OPERATOR} from "@/data/Operator";

// NOTE for the operator: have this policy reviewed by a lawyer before launch (DPDP Act 2023 obligations,
// grievance officer details). It describes how the current product actually handles data.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Privacy Policy",
	description: "How NearBlood collects, uses, shares and protects personal information of patients, donors and NGOs.",
	alternates: {canonical: "/privacy"},
};

export default async function PrivacyPage() {
	let contactEmail = "";
	try {
		contactEmail = (await getPublicSettings()).supportEmail;
	} catch {
		// Falls back to the in-app support route
	}
	const contact = contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : <>Help &amp; support in your NearBlood dashboard</>;

	const sections: TLegalSection[] = [
		{
			id: "who-we-are",
			title: "Who We Are",
			content: (
				<p>
					NearBlood (&quot;we&quot;, &quot;us&quot;) is a platform that connects people who need blood with verified NGOs and voluntary blood donors. It is an initiative of {OPERATOR.name}, {OPERATOR.address}, which is responsible for your personal data under this policy. This policy explains what personal information we handle when you use nearblood.com and our dashboards, and the choices you have. You can reach us at {contact}.
				</p>
			),
		},
		{
			id: "what-we-collect",
			title: "Information We Collect",
			content: (
				<>
					<h3>Your Account</h3>
					<p>You sign in with Google. We receive your name, email address and profile photo, and store the role you choose (requester, donor or NGO).</p>
					<h3>If You Request Blood</h3>
					<p>The patient&apos;s name, age and gender, the hospital and its location, the blood group and units needed, the date, a contact number, optional notes, proof of donation you upload, and any feedback you leave.</p>
					<h3>If You Register as a Donor</h3>
					<p>Your name, phone number, date of birth, gender, blood group, address and area, an optional photo, the NGO you choose, your availability, the requests and camps you take part in, and your donation certificates.</p>
					<h3>If You Register an NGO</h3>
					<p>Organisation details, registration certificate, the areas you cover, a contact person&apos;s details and government ID, your logo, and (to receive donations) bank details, PAN and 80G details. Bank account numbers are stored encrypted.</p>
					<h3>Payments</h3>
					<p>When you donate to an NGO we record the amount, the NGO, the request and the payment reference. Card, UPI and bank details are entered directly with our payment partners (Razorpay or CCAvenue). We never see or store them.</p>
					<h3>Messages and Technical Data</h3>
					<p>Records of the emails and WhatsApp messages we send you, your notification preferences, basic device and usage information, and error reports that help us fix problems. When you use &quot;near you&quot; on our home page, your browser&apos;s location is used for that search only and is not stored.</p>
				</>
			),
		},
		{
			id: "how-we-use",
			title: "How We Use It",
			content: (
				<ul>
					<li>To match blood requests with NGOs covering the hospital&apos;s area, and to let NGOs contact suitable donors.</li>
					<li>To show the progress of a request, issue and verify donation certificates, and track donation eligibility.</li>
					<li>To process thank-you donations to NGOs, issue receipts and pay NGOs their share.</li>
					<li>To send in-app notifications, emails and, if you agreed, WhatsApp messages about your requests, donations and camps.</li>
					<li>To verify NGOs, prevent misuse and fraud, keep records required by law, and improve NearBlood.</li>
				</ul>
			),
		},
		{
			id: "sharing",
			title: "Who We Share It With",
			content: (
				<>
					<ul>
						<li>
							<strong>NGOs:</strong> the NGOs near a request see its details so they can find donors. A donor&apos;s details are shared with the NGO they join, and with the requester&apos;s NGO when they are assigned to a request.
						</li>
						<li>
							<strong>Service providers</strong> who run parts of NearBlood for us: Google (sign-in), our database and file storage hosts, Razorpay and CCAvenue (payments), Meta (WhatsApp), our email provider, LocationIQ (place search), Vercel (hosting and analytics) and Sentry (error monitoring). They may only use the data to provide their service.
						</li>
						<li>
							<strong>Authorities</strong>, when the law requires it or to protect someone&apos;s safety.
						</li>
					</ul>
					<p>We do not sell personal information, and we never share your requests, donations, health details or contact details with advertisers.</p>
				</>
			),
		},
		{
			id: "ad-measurement",
			title: "Cookies and Ad Measurement",
			content: (
				<>
					<p>
						We advertise NearBlood on Facebook and Instagram. To know whether those ads work, our public pages and sign-up screens use the Meta Pixel, which sets cookies and tells Meta that a browser visited a page, reached the NGO registration form, or completed an NGO or donor
						registration. Meta may link this to your Facebook or Instagram account and use it to measure and improve our ads.
					</p>
					<p>
						The Pixel is not loaded inside the requester, donor, NGO or admin dashboards, and we don&apos;t send Meta your name, email, phone number, blood group, requests or donation details. You can block it with your browser&apos;s cookie or tracker settings, or
						control ads in your Meta account&apos;s ad preferences. NearBlood keeps working either way.
					</p>
				</>
			),
		},
		{
			id: "public",
			title: "What Is Public",
			content: (
				<ul>
					<li>NGO profiles: name, logo, type, areas covered and activity numbers.</li>
					<li>The Wall of Heroes shows donors as first name and last initial, with blood group, NGO and a badge. Donors can switch this off in their profile.</li>
					<li>Anyone with a certificate number can verify it and see the donor&apos;s name, blood group, the NGO and the hospital. Patient names are not shown.</li>
				</ul>
			),
		},
		{
			id: "health-data",
			title: "Health Information",
			content: <p>Blood group, donation history and the patient details in a request are sensitive. We use them only to coordinate blood donation, limit who can see them, and never show them publicly beyond what is described above.</p>,
		},
		{
			id: "retention",
			title: "How Long We Keep It",
			content: (
				<p>
					We keep account and donation records while your account is active and for as long as needed for certificates, NGO payouts, accounting and legal obligations. Payment and payout records are kept for the period required by Indian tax law. You can ask us to delete your account; we will remove or anonymise your data unless we must keep it by law.
				</p>
			),
		},
		{
			id: "security",
			title: "How We Protect It",
			content: <p>Data is sent over encrypted connections. Documents and donation proofs are only visible to the people involved and our team. Payment gateway keys and bank account numbers are encrypted at rest, and sensitive admin actions are logged.</p>,
		},
		{
			id: "your-rights",
			title: "Your Rights",
			content: (
				<>
					<p>Under India&apos;s Digital Personal Data Protection Act, 2023 you can:</p>
					<ul>
						<li>ask what personal data we hold about you and how it is used;</li>
						<li>correct or update it (most details can be changed from your dashboard);</li>
						<li>ask us to erase it, or withdraw consent, for example to WhatsApp messages (reply STOP, or switch it off in your profile);</li>
						<li>nominate someone to exercise these rights for you; and</li>
						<li>raise a grievance with us, and if unresolved, with the Data Protection Board of India.</li>
					</ul>
					<p>To make a request, contact us at {contact}.</p>
				</>
			),
		},
		{
			id: "age",
			title: "Age",
			content: <p>You must be at least 18 to create an account. Donors must be between 18 and 65. If you request blood for a minor, you confirm that you are their parent or guardian or are acting with their permission.</p>,
		},
		{
			id: "changes",
			title: "Changes and Contact",
			content: (
				<p>
					We will update this page when our practices change and show the new date at the top. For important changes we will also notify you in the app. Questions or complaints: {contact}.
				</p>
			),
		},
	];

	return (
		<PublicShell>
			<LegalPage title="Privacy Policy" intro="What we collect, why, who sees it, and the choices you have." updated="7 December 2026" sections={sections} />
		</PublicShell>
	);
}
