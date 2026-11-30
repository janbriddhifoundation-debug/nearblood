import type {Metadata} from "next";
import Link from "next/link";
import {CustomerServiceOutlined, EnvironmentOutlined, MailOutlined, PhoneOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import {OPERATOR} from "@/data/Operator";

export const metadata: Metadata = {
	title: "Contact us",
	description: `Contact the NearBlood team at ${OPERATOR.name}: email, phone and address for support, partnerships and payment questions.`,
	alternates: {canonical: "/contact"},
};

const CHANNELS = [
	{icon: <MailOutlined />, title: "Email", value: OPERATOR.supportEmail, href: `mailto:${OPERATOR.supportEmail}`, hint: "Requests, donations, NGO and donor questions. We reply within 2 working days."},
	{icon: <PhoneOutlined />, title: "Phone", value: OPERATOR.phone, href: OPERATOR.phoneHref, hint: "Monday to Saturday, 10 am to 6 pm IST."},
	{icon: <EnvironmentOutlined />, title: "Address", value: OPERATOR.address, href: null, hint: OPERATOR.name},
];

export default function ContactPage() {
	return (
		<PublicShell>
			<PageHero eyebrow="Contact" title="We're here to help" description={`NearBlood is an initiative of ${OPERATOR.name}, ${OPERATOR.description}. Write or call us about requests, donations, payments or partnerships.`} />

			<section className="py-14 sm:py-20">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
					{CHANNELS.map((channel) => (
						<div key={channel.title} className="rounded-2xl border border-gray-200 bg-white p-6">
							<div className="h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center text-lg !text-brand mb-4">{channel.icon}</div>
							<div className="text-sm font-semibold uppercase tracking-wider text-gray-500">{channel.title}</div>
							{channel.href ? (
								<a href={channel.href} className="mt-1 block font-display text-lg font-semibold !text-ink hover:!text-brand break-words">
									{channel.value}
								</a>
							) : (
								<div className="mt-1 font-display text-lg font-semibold text-ink">{channel.value}</div>
							)}
							<p className="mt-2 text-sm text-gray-500">{channel.hint}</p>
						</div>
					))}
				</div>

				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
					<div className="rounded-2xl bg-gray-50 border border-gray-100 p-6">
						<h2 className="text-lg font-semibold text-ink flex items-center gap-2">
							<CustomerServiceOutlined className="!text-brand" /> Already have an account?
						</h2>
						<p className="mt-2 text-gray-600">Raise a ticket from <strong>Help &amp; support</strong> in your dashboard. You can follow the replies there, and we&apos;ll notify you when we answer.</p>
					</div>
					<div className="rounded-2xl bg-gray-50 border border-gray-100 p-6">
						<h2 className="text-lg font-semibold text-ink">Payments and refunds</h2>
						<p className="mt-2 text-gray-600">
							For a donation you made on NearBlood, email us with the payment ID from your receipt. See our{" "}
							<Link href="/refund-policy" className="font-medium">
								cancellation &amp; refund policy
							</Link>
							.
						</p>
					</div>
				</div>

				<p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 text-sm text-gray-500">
					In a medical emergency, contact the hospital and nearby blood banks directly as well. NearBlood is a coordination platform, not a blood bank.
				</p>
			</section>
		</PublicShell>
	);
}
