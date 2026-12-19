import type {Metadata} from "next";
import Link from "next/link";
import {BankOutlined, ClockCircleOutlined, CustomerServiceOutlined, HeartOutlined, MailOutlined, RightOutlined, ShopOutlined, WalletOutlined} from "@ant-design/icons";
import PublicShell from "@/components/Public/PublicShell";
import PageHero from "@/components/Public/PageHero";
import ContactForm from "@/components/Public/ContactForm";
import {OPERATOR} from "@/data/Operator";

export const metadata: Metadata = {
	title: "Contact Us",
	description: `Send the NearBlood team a message about blood requests, donors, NGO partnerships, company programmes or payments. Run by ${OPERATOR.name}.`,
	alternates: {canonical: "/contact"},
};

const QUICK_LINKS = [
	{icon: <HeartOutlined />, label: "Become a blood donor", href: "/for-donors"},
	{icon: <BankOutlined />, label: "Register your NGO", href: "/for-ngos"},
	{icon: <ShopOutlined />, label: "Programme for companies", href: "/for-companies"},
	{icon: <WalletOutlined />, label: "Cancellation & refund policy", href: "/refund-policy"},
];

export default function ContactPage() {
	return (
		<PublicShell>
			<PageHero eyebrow="Contact" title="We're Here to Help" description={`Questions about blood requests, donors, NGO partnerships or payments? Send us a message and the NearBlood team at ${OPERATOR.name} will get back to you.`} />

			<section className="py-14 sm:py-20 bg-gray-50">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
					<div className="lg:col-span-3 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
						<h2 className="font-display text-2xl font-semibold text-ink">Send Us a Message</h2>
						<p className="mt-1 mb-6 text-gray-600">Fill in the form and we&apos;ll reply by email.</p>
						<ContactForm />
					</div>

					<div className="lg:col-span-2 flex flex-col gap-5">
						<div className="rounded-2xl border border-gray-200 bg-white p-6">
							<div className="h-11 w-11 rounded-full bg-brand-soft flex items-center justify-center text-lg !text-brand mb-4">
								<MailOutlined />
							</div>
							<div className="text-sm font-semibold uppercase tracking-wider text-gray-500">Prefer Email?</div>
							<a href={`mailto:${OPERATOR.supportEmail}`} className="mt-1 block font-display text-lg font-semibold !text-ink hover:!text-brand break-words">
								{OPERATOR.supportEmail}
							</a>
							<p className="mt-3 flex items-center gap-2 text-sm text-gray-500">
								<ClockCircleOutlined /> We reply within 2 working days.
							</p>
						</div>

						<div className="rounded-2xl border border-gray-200 bg-white p-6">
							<h2 className="text-lg font-semibold text-ink flex items-center gap-2">
								<CustomerServiceOutlined className="!text-brand" /> Already Have an Account?
							</h2>
							<p className="mt-2 text-gray-600">Raise a ticket from <strong>Help &amp; Support</strong> in your dashboard. You can follow the replies there, and we&apos;ll notify you when we answer.</p>
						</div>

						<div className="rounded-2xl border border-gray-200 bg-white p-6">
							<h2 className="text-lg font-semibold text-ink">Looking for Something Else?</h2>
							<ul className="mt-3 p-0 list-none divide-y divide-gray-100">
								{QUICK_LINKS.map((link) => (
									<li key={link.href}>
										<Link href={link.href} className="flex items-center gap-3 py-3 !text-gray-700 hover:!text-brand">
											<span className="!text-brand">{link.icon}</span>
											<span className="flex-1 font-medium">{link.label}</span>
											<RightOutlined className="text-xs text-gray-400" />
										</Link>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>

				<p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 text-sm text-gray-500">
					In a medical emergency, contact the hospital and nearby blood banks directly as well. NearBlood is a coordination platform, not a blood bank.
				</p>
			</section>
		</PublicShell>
	);
}
