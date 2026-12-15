import type {Metadata} from "next";
import {BarChartOutlined, CalendarOutlined, CheckCircleFilled, LockOutlined, QrcodeOutlined, SafetyCertificateOutlined, TeamOutlined, TrophyOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import JoinButton from "@/components/Public/JoinButton";
import {BenefitGrid, TBenefit} from "@/components/Public/Benefits";
import CompanyEnquiryPublicForm from "@/components/Public/CompanyEnquiryPublicForm";
import JsonLd from "@/components/Seo/JsonLd";
import {CSR_CREDENTIALS, CSR_USES} from "@/data/Company";
import {OPERATOR} from "@/data/Operator";
import {absoluteUrl, breadcrumbJsonLd, faqJsonLd, SITE_NAME} from "@/data/Seo";

export const metadata: Metadata = {
	title: "Employee Blood Donation Program for Companies | CSR & Employee Engagement",
	description: "Start a free employee blood donor programme: employees join as blood donors with verified NGOs near them, you get an engagement dashboard, office blood donation camps and co-branded certificates. CSR partnerships with an 80G, 12A and CSR-1 registered non-profit.",
	alternates: {canonical: "/for-companies"},
	keywords: ["employee engagement program", "corporate blood donation drive", "CSR blood donation", "workplace blood donation camp", "employee volunteering India", "blood donor program for companies"],
};

const BENEFITS: TBenefit[] = [
	{icon: <TeamOutlined />, title: "Employee Engagement That Matters", text: "Employees join with one link and become blood donors with a verified NGO near their home or office. Real impact, not a one-day event."},
	{icon: <BarChartOutlined />, title: "Impact Dashboard", text: "See how many employees joined, approved donors by blood group, and units donated each month, by office and department."},
	{icon: <CalendarOutlined />, title: "Office Blood Donation Camps", text: "We connect you with a verified NGO or blood bank to run a camp at your office. Every camp donation counts on your dashboard."},
	{icon: <SafetyCertificateOutlined />, title: "Co-branded Certificates", text: "Every donation gets a verifiable certificate with your company logo next to NearBlood's. Great for recognition and internal comms."},
	{icon: <LockOutlined />, title: "Privacy by Design", text: "You see totals. Names and blood groups only if each employee agrees. Phone numbers and health details are never shared with employers."},
	{icon: <TrophyOutlined />, title: "Free, With Optional CSR", text: "The programme costs nothing. If you'd like to go further, fund camps and the platform through a CSR partnership."},
];

const STEPS = [
	{title: "Register Your Company", text: "Sign in with your work Google account, choose “I Represent a Company” and add your offices. Takes 5 minutes."},
	{title: "We Verify You", text: "Our team checks your company and approves it, usually within 1–2 working days."},
	{title: "Share Your Invite Link", text: "Post the link or QR on your intranet, email or notice boards. Optionally require a work email to join."},
	{title: "Watch the Impact Grow", text: "Employees donate when patients near them need blood, and at office camps. You see it all on your dashboard."},
];

const QUESTIONS = [
	{question: "Does the employee blood donor programme cost anything?", answer: "No. Registering your company, inviting employees, the dashboard and certificates are all free. CSR partnerships and donations are optional."},
	{question: "What can our company see about employees?", answer: "Totals only: how many joined, how many are approved donors, blood groups in aggregate and units donated. An employee's name and blood group are shown only if that employee chooses to share them. Contact and health details are never shared."},
	{question: "Who contacts employees when blood is needed?", answer: "The verified NGO each employee chooses when registering as a donor. NearBlood and the NGO contact donors only when a patient near them needs their blood group, and donors can always say no."},
	{question: "Can we hold a blood donation camp at our office?", answer: "Yes. Request a camp from your company dashboard or the form on this page. We connect you with a verified NGO or licensed blood bank near your office that runs the camp."},
	{question: "Can our CSR budget support NearBlood?", answer: `Yes. NearBlood is run by ${OPERATOR.name}, a non-profit registered under CSR-1, 12A and 80G. We share the registration documents and coordinate CSR projects and donations by email.`},
	{question: "Is it only for large companies?", answer: "No. Startups, SMEs, PSUs, hospitals, colleges and multinational offices in India can all run a programme. Any team that wants to help patients find blood is welcome."},
];

const breadcrumbs = [
	{name: "Home", path: "/"},
	{name: "For Companies", path: "/for-companies"},
];

const serviceJsonLd = {
	"@context": "https://schema.org",
	"@type": "Service",
	name: "Employee Blood Donor Programme",
	serviceType: "Corporate blood donation and employee engagement programme",
	provider: {"@type": "NGO", name: OPERATOR.name, url: OPERATOR.website},
	brand: {"@type": "Brand", name: SITE_NAME},
	areaServed: {"@type": "Country", name: "India"},
	url: absoluteUrl("/for-companies"),
	offers: {"@type": "Offer", price: "0", priceCurrency: "INR"},
};

export default function ForCompaniesPage() {
	return (
		<PublicShell>
			<JsonLd data={faqJsonLd(QUESTIONS)} />
			<JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
			<JsonLd data={serviceJsonLd} />

			<PageHero eyebrow="For Companies" title="Employee blood donation programme for your workplace" description="Turn your workforce into a blood donor network that helps patients near your offices. A free employee engagement programme with an impact dashboard, office camps and co-branded certificates.">
				<div className="flex flex-col sm:flex-row sm:items-center gap-5">
					<JoinButton target="company" label="Register Your Company" />
					<a href="#talk-to-us" className="!text-white font-semibold underline underline-offset-4 hover:!text-red-100">
						Talk to Us First
					</a>
				</div>
				<ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-300 p-0 list-none">
					{["Free for companies", "Verified NGOs only", "Employee privacy first"].map((item) => (
						<li key={item} className="flex items-center gap-2">
							<CheckCircleFilled className="!text-green-400" /> {item}
						</li>
					))}
				</ul>
			</PageHero>

			<section className="py-16 sm:py-20 bg-gray-50">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="max-w-3xl mb-10">
						<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Why companies join</div>
						<h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">A corporate blood donation drive that runs all year</h2>
						<p className="mt-3 text-lg text-gray-600">Most workplace blood donation camps happen once a year. With NearBlood, employees stay registered as donors and help whenever a patient near them needs their blood group.</p>
					</div>
					<BenefitGrid benefits={BENEFITS} />
				</div>
			</section>

			<section className="py-16 sm:py-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="max-w-3xl mb-10">
						<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Getting started</div>
						<h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">How the Programme Works</h2>
					</div>
					<ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 p-0 list-none">
						{STEPS.map((step, index) => (
							<li key={step.title} className="flex gap-4 md:block rounded-2xl border border-gray-100 p-5 sm:p-6">
								<div className="h-9 w-9 shrink-0 rounded-full bg-brand text-white font-display font-semibold flex items-center justify-center">{index + 1}</div>
								<div>
									<h3 className="md:mt-4 text-base font-semibold text-ink">{step.title}</h3>
									<p className="mt-1 md:mt-2 text-sm text-gray-600 leading-relaxed">{step.text}</p>
								</div>
							</li>
						))}
					</ol>
					<div className="mt-8 rounded-2xl bg-gray-50 border border-gray-100 p-5 sm:p-6 flex gap-4 items-start">
						<span className="flex-none h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center !text-brand text-lg">
							<QrcodeOutlined />
						</span>
						<p className="m-0 text-gray-700">
							<strong className="text-ink">For employees it takes two minutes:</strong> scan the QR or open the link, sign in, choose what the company may see, then add blood group and area. A verified NGO near them approves them as a donor.
						</p>
					</div>
				</div>
			</section>

			<section className="py-16 sm:py-20 bg-gradient-to-br from-slate-800 via-slate-700 to-gray-800 text-white">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
					<div>
						<div className="text-sm font-semibold uppercase tracking-wider text-red-300 mb-2">CSR partnerships</div>
						<h2 className="text-3xl md:text-4xl font-bold tracking-tight !text-white">Support blood donation through your CSR</h2>
						<p className="mt-3 text-lg text-gray-300">
							NearBlood is run by {OPERATOR.name}, {OPERATOR.description}. Blood donation and healthcare fall under Schedule VII of the Companies Act, and we&apos;re registered to receive CSR funds and tax-exempt donations.
						</p>
						<ul className="mt-6 space-y-3 p-0 list-none">
							{CSR_CREDENTIALS.map((item) => (
								<li key={item.title} className="flex gap-3">
									<CheckCircleFilled className="!text-green-400 mt-1" />
									<span>
										<strong className="text-white">{item.title}</strong> <span className="text-gray-300">{item.text}</span>
									</span>
								</li>
							))}
						</ul>
					</div>
					<div className="rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8">
						<h3 className="text-xl font-semibold !text-white mt-0">What your CSR funds</h3>
						<ul className="mt-4 space-y-2 pl-5 text-gray-200">
							{CSR_USES.map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
						<p className="mt-5 mb-0 text-sm text-gray-400">We share registration certificates, project proposals and utilisation reports by email.</p>
					</div>
				</div>
			</section>

			<section id="talk-to-us" className="py-16 sm:py-20 scroll-mt-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-5 gap-10">
					<div className="lg:col-span-2">
						<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Talk to us</div>
						<h2 className="text-3xl font-bold tracking-tight text-ink">Plan your programme, camp or CSR project</h2>
						<p className="mt-3 text-gray-600">Tell us a little about your company and we&apos;ll reply by email within 2 working days. Prefer to start right away? Register your company: it&apos;s free.</p>
						<p className="mt-3 text-gray-600">
							Email: <a href={`mailto:${OPERATOR.supportEmail}`}>{OPERATOR.supportEmail}</a>
						</p>
					</div>
					<div className="lg:col-span-3 rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
						<CompanyEnquiryPublicForm />
					</div>
				</div>
			</section>

			<section className="pb-16 sm:pb-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
					<div>
						<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Questions</div>
						<h2 className="text-3xl font-bold tracking-tight text-ink">Good to Know</h2>
					</div>
					<dl className="lg:col-span-2 divide-y divide-gray-100 border-y border-gray-100">
						{QUESTIONS.map((item) => (
							<div key={item.question} className="py-5">
								<dt className="font-semibold text-ink">{item.question}</dt>
								<dd className="mt-2 ml-0 text-gray-600 leading-relaxed">{item.answer}</dd>
							</div>
						))}
					</dl>
				</div>
			</section>

			<section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
				<div className="rounded-3xl bg-brand px-6 py-12 sm:px-12 text-center">
					<h2 className="text-2xl sm:text-3xl font-bold !text-white">Start your employee blood donor programme</h2>
					<p className="mt-3 text-red-50 max-w-xl mx-auto">Free to set up. Your employees could be helping a patient near your office this month.</p>
					<div className="mt-7">
						<JoinButton target="company" label="Register Your Company" variant="light" />
					</div>
				</div>
			</section>
		</PublicShell>
	);
}
