import React from "react";
import Link from "next/link";
import {
	AuditOutlined,
	BarChartOutlined,
	CalendarOutlined,
	CustomerServiceOutlined,
	FileTextOutlined,
	MessageOutlined,
	RocketOutlined,
	SafetyCertificateOutlined,
	UsergroupAddOutlined,
	WalletOutlined,
} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";

type TSection = {id: string; icon: React.ReactNode; title: string; intro: string; steps: React.ReactNode[]; link?: {href: string; label: string}};

const SECTIONS: TSection[] = [
	{
		id: "start",
		icon: <RocketOutlined />,
		title: "Getting Started",
		intro: "A few minutes of setup makes everything else work better.",
		steps: [
			<>Open <strong>NGO Profile</strong>, upload your logo and check your contact details and the <strong>locations you serve</strong>. Blood requests and nearby donors are matched to these locations; to change them, raise a ticket from Help &amp; Support.</>,
			<>Add your <strong>bank account</strong> under Donations Received if you want to receive donations (see &ldquo;Receiving funds&rdquo; below).</>,
			<>Add the donors you already work with, and share your invite link so new donors can join you.</>,
		],
		link: {href: "/ngo/profile-settings", label: "Open NGO Profile"},
	},
	{
		id: "donors",
		icon: <UsergroupAddOutlined />,
		title: "Donors",
		intro: "Your donor list, organised by blood group and last donation.",
		steps: [
			<><strong>Add donor</strong> to enter someone yourself. If they later sign in to NearBlood with the same email, they can link that record to their own account.</>,
			<><strong>Invite link and QR code:</strong> share them in WhatsApp groups, on social media or at camps. People who sign up through the link appear under <strong>Pending approval</strong>.</>,
			<>Check each pending donor and <strong>approve</strong> or <strong>reject</strong> them. Approved donors become active and can be assigned to requests.</>,
			<>NearBlood tracks each donor&apos;s last donation, so you can see who is eligible to donate again (90 days for men, 120 days for women).</>,
		],
		link: {href: "/ngo/donors", label: "Go to Donors"},
	},
	{
		id: "requests",
		icon: <FileTextOutlined />,
		title: "Blood Requests",
		intro: "Requests from hospitals in the locations you serve come straight to you.",
		steps: [
			<>Open <strong>Blood requests</strong> to see requests near you with the blood group, units, hospital and date needed.</>,
			<>Choose <strong>Find Donors</strong>. Your matching donors are picked for you: ask them all by email with one click.</>,
			<>Donors answer with one tap, without signing in. Call the ones who say yes, then <strong>confirm</strong> them. Only then does the family see their details.</>,
			<>Share <strong>your request link</strong> so families can send a request only to you.</>,
			<>Act quickly: patients usually need blood within hours.</>,
		],
		link: {href: "/ngo/requests", label: "Go to Blood Requests"},
	},
	{
		id: "verification",
		icon: <AuditOutlined />,
		title: "Donation Proof and Verification",
		intro: "Proof closes the request and earns your donors their certificates.",
		steps: [
			<>After the donation, the family uploads proof (for example the blood bank slip). You can also upload it yourself from <strong>Donation verification</strong>.</>,
			<>The proof closes the request. Our team checks it; if it isn&apos;t clear, you&apos;ll be asked for a new one.</>,
			<>Under <strong>Certificates</strong>, mark which donors gave blood and issue their certificates.</>,
		],
		link: {href: "/ngo/donation-verification", label: "Go to Confirm Donations"},
	},
	{
		id: "certificates",
		icon: <SafetyCertificateOutlined />,
		title: "Certificates",
		intro: "Every verified donation gets a certificate with your logo next to NearBlood's.",
		steps: [
			<>Each certificate has a unique number and QR code that anyone can check on NearBlood.</>,
			<>Download or share certificates from <strong>Certificates</strong>. Donors with a login can download their own.</>,
		],
		link: {href: "/ngo/certificate-management", label: "Go to Certificates"},
	},
	{
		id: "camps",
		icon: <CalendarOutlined />,
		title: "Blood Donation Camps",
		intro: "Publish camps and let nearby donors RSVP.",
		steps: [
			<>Create a camp with the date, time, venue and how many donors you need.</>,
			<>Donors near the venue see it on NearBlood and RSVP in one tap. They get a reminder the day before.</>,
			<>After the camp, record the units collected so they count in your impact numbers.</>,
		],
		link: {href: "/ngo/blood-donation-events", label: "Go to Blood Camps"},
	},
	{
		id: "communication",
		icon: <MessageOutlined />,
		title: "Message Donors",
		intro: "Reach all your approved donors at once.",
		steps: [<>Send a message for an urgent need, an upcoming camp or a thank-you. It appears under the bell in their donor dashboard.</>],
		link: {href: "/ngo/communication-notification", label: "Go to Message Donors"},
	},
	{
		id: "reports",
		icon: <BarChartOutlined />,
		title: "Reports, Analytics and Impact",
		intro: "Numbers for your team, your donors and your annual report.",
		steps: [
			<><strong>Reports &amp; analytics</strong> shows donor assignments with filters, and you can export the data.</>,
			<><strong>Impact</strong> shows requests served, certificates issued, units collected at camps and donor activity.</>,
		],
		link: {href: "/ngo/impact-dashboard", label: "Go to Impact"},
	},
];

const FUNDS_STEPS = [
	{title: "You Help Fulfil a Request", text: "Your donors give blood for a patient through a request on NearBlood."},
	{title: "We Ask the Family to Thank You", text: "Once the request is closed, we invite the family to make a thank-you donation to your NGO, on your behalf."},
	{title: "The Donation Is Added to Your Account", text: "When they pay, the amount is added to your NGO's balance under Donations & payouts. We keep a small platform fee to run NearBlood."},
	{title: "We Pay It to Your Bank", text: "Your balance is transferred to your verified bank account. Every payout is listed with its bank reference."},
];

export default function NgoGuidePage() {
	return (
		<div className="dashboard-page">
			<PageHeader title="Guide" description={<>Everything your NGO can do on NearBlood, and how to use it.</>} />

			{/* Jump links */}
			<nav aria-label="Guide Sections" className="flex flex-wrap gap-2 mb-8">
				{[...SECTIONS.slice(0, 2), {id: "funds", title: "Receiving Funds"}, ...SECTIONS.slice(2), {id: "help", title: "Getting Help"}].map((section) => (
					<a key={section.id} href={`#${section.id}`} className="text-sm px-3 py-1.5 rounded-full border border-gray-200 !bg-white !text-gray-700 hover:!border-red-300 hover:!text-brand">
						{section.title}
					</a>
				))}
			</nav>

			<div className="space-y-6">
				{SECTIONS.slice(0, 2).map((section) => (
					<GuideSection key={section.id} section={section} />
				))}

				{/* Funds: the part NGOs ask about most */}
				<section id="funds" className="scroll-mt-24 rounded-2xl border border-red-100 bg-red-50/50 p-6 sm:p-8">
					<div className="flex items-center gap-3">
						<span className="h-11 w-11 rounded-xl bg-brand text-white flex items-center justify-center text-lg">
							<WalletOutlined />
						</span>
						<div>
							<h2 className="text-xl font-semibold text-gray-900 !m-0">Receiving Funds</h2>
							<p className="text-sm text-gray-600 !m-0">How your NGO receives donations through NearBlood.</p>
						</div>
					</div>

					<ol className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
						{FUNDS_STEPS.map((step, index) => (
							<li key={step.title} className="rounded-xl bg-white border border-gray-100 p-5">
								<div className="h-8 w-8 rounded-full bg-brand text-white font-semibold flex items-center justify-center">{index + 1}</div>
								<div className="mt-3 font-semibold text-gray-900">{step.title}</div>
								<p className="mt-1 text-sm text-gray-600 !mb-0">{step.text}</p>
							</li>
						))}
					</ol>

					<div className="mt-6 rounded-xl bg-white border border-gray-100 p-5">
						<div className="font-semibold text-gray-900">To start receiving donations</div>
						<ul className="mt-2 list-disc pl-5 text-sm text-gray-600 space-y-1">
							<li>
								Add your bank account under <strong>Donations Received → Bank &amp; Terms</strong>, and accept the NGO partner terms.
							</li>
							<li>Our team verifies the account. Until then, families can&apos;t choose your NGO for a donation.</li>
							<li>You&apos;re notified for every donation, and each one is listed with the request it came from.</li>
						</ul>
						<Link href="/ngo/donations" className="inline-block mt-3 text-sm font-medium">
							Go to Donations &amp; Payouts →
						</Link>
					</div>
				</section>

				{SECTIONS.slice(2).map((section) => (
					<GuideSection key={section.id} section={section} />
				))}

				<section id="help" className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-6 sm:p-8">
					<div className="flex items-center gap-3">
						<span className="h-11 w-11 rounded-xl bg-red-50 !text-brand flex items-center justify-center text-lg">
							<CustomerServiceOutlined />
						</span>
						<h2 className="text-xl font-semibold text-gray-900 !m-0">Getting Help</h2>
					</div>
					<p className="mt-4 text-gray-600">
						Stuck or found a problem? Raise a ticket from <strong>Help &amp; Support</strong> and our team will reply there. NearBlood is free for NGOs.
					</p>
					<Link href="/ngo/support-helpdesk" className="text-sm font-medium">
						Go to Support &amp; Helpdesk →
					</Link>
				</section>
			</div>
		</div>
	);
}

function GuideSection({section}: {section: TSection}) {
	return (
		<section id={section.id} className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-6 sm:p-8">
			<div className="flex items-center gap-3">
				<span className="h-11 w-11 rounded-xl bg-red-50 !text-brand flex items-center justify-center text-lg">{section.icon}</span>
				<div>
					<h2 className="text-xl font-semibold text-gray-900 !m-0">{section.title}</h2>
					<p className="text-sm text-gray-600 !m-0">{section.intro}</p>
				</div>
			</div>
			<ol className="mt-5 space-y-3">
				{section.steps.map((step, index) => (
					<li key={index} className="flex gap-3 text-gray-700">
						<span className="flex-none h-6 w-6 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold flex items-center justify-center mt-0.5">{index + 1}</span>
						<span>{step}</span>
					</li>
				))}
			</ol>
			{section.link && (
				<Link href={section.link.href} className="inline-block mt-4 text-sm font-medium">
					{section.link.label} →
				</Link>
			)}
		</section>
	);
}
