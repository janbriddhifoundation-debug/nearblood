import React from "react";
import {
	BankOutlined,
	BellOutlined,
	GiftOutlined,
	CalendarOutlined,
	EnvironmentOutlined,
	EyeInvisibleOutlined,
	FileProtectOutlined,
	GlobalOutlined,
	HistoryOutlined,
	LineChartOutlined,
	PauseCircleOutlined,
	SafetyCertificateOutlined,
	TeamOutlined,
	TrophyOutlined,
} from "@ant-design/icons";

// soon: not live yet; pages pass it through only while the feature is off, and the card shows an "Opening soon" tag
export type TBenefit = {icon: React.ReactNode; title: string; text: string; soon?: boolean};

// Shared by the public landing pages (/for-ngos, /for-donors) and the registration screens
export const NGO_BENEFITS: TBenefit[] = [
	{icon: <BankOutlined />, title: "Get Funded for the Work You Do", text: "When your NGO fulfils a blood request, the family is invited to send your NGO a thank-you donation. We pay it out to your bank account."},
	{icon: <TeamOutlined />, title: "Your Donor List, Organised", text: "Add donors, see who is eligible by blood group and last donation, and approve donors who sign up under you."},
	{icon: <SafetyCertificateOutlined />, title: "Certificates with Your Logo", text: "Every verified donation gets a QR certificate showing your logo next to NearBlood's."},
	{icon: <CalendarOutlined />, title: "Camps with RSVP", text: "Publish blood donation camps. Nearby donors see them on the home page and can RSVP."},
	{icon: <EnvironmentOutlined />, title: "Requests from Your Area", text: "Blood requests from hospitals in the locations you serve come straight to your dashboard.", soon: true},
	{icon: <GlobalOutlined />, title: "A Public Profile", text: "A verified profile page and a place on the NGO leaderboard help people find and trust you."},
	{icon: <BellOutlined />, title: "Alerts That Keep You Moving", text: "In-app, email and WhatsApp alerts for new requests, proofs and donor sign-ups."},
	{icon: <LineChartOutlined />, title: "Reports", text: "See requests served, units collected and donor activity, ready for your annual report."},
];

export const DONOR_BENEFITS: TBenefit[] = [
	{icon: <EnvironmentOutlined />, title: "Help People Near You", text: "Join a verified NGO in your area. They contact you only when someone nearby needs your blood group."},
	{icon: <PauseCircleOutlined />, title: "You Stay in Control", text: "Say no to any request and pause your availability whenever you need to."},
	{icon: <FileProtectOutlined />, title: "Certificates for Every Donation", text: "Download a certificate with a QR code that anyone can verify."},
	{icon: <HistoryOutlined />, title: "Your Donation History", text: "See every donation, and when you're eligible to give again."},
	{icon: <CalendarOutlined />, title: "Camps Near You", text: "Find blood donation camps in your area and RSVP in one tap."},
	{icon: <TrophyOutlined />, title: "Wall of Heroes", text: "Earn badges and a place on the Wall of Heroes. You can switch it off any time."},
	{icon: <EyeInvisibleOutlined />, title: "Your Details Stay Private", text: "Your phone number and address are only shared with your NGO, never shown publicly."},
	{icon: <GiftOutlined />, title: "Free, Always", text: "Donating through NearBlood is voluntary and unpaid, and the app is free to use."},
];

// Large card grid for landing pages
// mobileLimit: on phones only the first few cards show (see CollapsibleBenefitGrid)
export const BenefitGrid = ({benefits, mobileLimit}: {benefits: TBenefit[]; mobileLimit?: number}) => (
	<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
		{benefits.map((benefit, index) => (
			<div key={benefit.title} className={`${mobileLimit !== undefined && index >= mobileLimit ? "hidden" : "flex"} gap-4 sm:block rounded-2xl bg-white border border-gray-100 p-5 sm:p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all`}>
				<div className="h-11 w-11 shrink-0 rounded-full bg-brand-soft flex items-center justify-center text-lg !text-brand sm:mb-4">{benefit.icon}</div>
				<div>
					<h3 className="text-base font-semibold text-ink">
						{benefit.title}
						{benefit.soon && <span className="ml-2 align-middle whitespace-nowrap rounded-full bg-amber-50 text-amber-700 px-2 py-0.5 text-[11px] font-semibold">Opening soon</span>}
					</h3>
					<p className="mt-1 sm:mt-2 text-sm text-gray-600 leading-relaxed">{benefit.text}</p>
				</div>
			</div>
		))}
	</div>
);

// Compact list for the side of registration forms
export const BenefitPanel = ({title, benefits, footer}: {title: string; benefits: TBenefit[]; footer?: React.ReactNode}) => (
	<aside className="rounded-2xl bg-ink text-white p-6 sm:p-7">
		<div className="text-xs font-semibold uppercase tracking-wider text-red-300">Why join</div>
		<h2 className="mt-1 text-xl font-semibold !text-white">{title}</h2>
		<ul className="mt-5 space-y-4">
			{benefits.map((benefit) => (
				<li key={benefit.title} className="flex gap-3">
					<span className="h-8 w-8 shrink-0 rounded-full bg-white/10 flex items-center justify-center !text-red-300">{benefit.icon}</span>
					<div>
						<div className="font-medium text-white">{benefit.title}</div>
						<div className="text-sm text-gray-300 leading-relaxed">{benefit.text}</div>
					</div>
				</li>
			))}
		</ul>
		{footer && <div className="mt-6 pt-5 border-t border-white/10 text-sm text-gray-300">{footer}</div>}
	</aside>
);
