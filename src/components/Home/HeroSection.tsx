"use client";

import React from "react";
import {message} from "antd";
import {ArrowRightOutlined, BankOutlined, CheckCircleFilled, HeartFilled, UserAddOutlined} from "@ant-design/icons";
import {useSession} from "next-auth/react";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";
import HeroBackdrop from "./HeroBackdrop";
import QuickRequestForm from "./QuickRequestForm";

const TRUST_POINTS = ["Verified NGOs Only", "Free For Patients", "QR-Verified Donor Certificates"];

type THeroAction = {key: "user" | "donor" | "ngo"; title: string; text: string; icon: React.ReactNode; badge?: string; primary?: boolean};

const HeroSection = ({requestsEnabled}: {requestsEnabled: boolean}) => {
	const joinAs = useJoinAs();

	const joinCta = useJoinCta();
	const {status} = useSession();
	const donor = joinCta("donor");
	const ngo = joinCta("ngo");
	const requester = joinCta("user");

	// Signed-in people see where to continue instead of "Register" options that no longer apply
	const actions = (
		[
			{key: "user", title: requester.label, text: requester.text ?? "", icon: <HeartFilled />, primary: true, badge: requestsEnabled ? undefined : "Opening Soon", hidden: requester.hidden},
			{key: "donor", title: donor.label, text: donor.text ?? "", icon: <UserAddOutlined />, hidden: donor.hidden},
			{key: "ngo", title: ngo.label, text: ngo.text ?? "", icon: <BankOutlined />, hidden: ngo.hidden},
		] as (THeroAction & {hidden: boolean})[]
	).filter((action) => !action.hidden);
	const signedIn = status === "authenticated";

	const handleAction = (key: THeroAction["key"]) => {
		if (key === "user" && !requestsEnabled) {
			message.info("Blood requests open soon. NGOs and donors can join now.");
			return;
		}
		joinAs(key);
	};

	return (
		<section className="relative isolate flex items-center min-h-[72vh] px-4 py-14 sm:py-20">
			<HeroBackdrop />
			<div className="relative max-w-7xl mx-auto w-full sm:px-2 lg:px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
				{/* Message */}
				<div className="lg:col-span-7 text-white">
					<div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-sm mb-6">
						<HeartFilled className="!text-brand" /> Blood, From People Near You
					</div>
					<h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
						Find Blood Fast. <span className="text-[#F2303F]">Give Blood</span> Where It&apos;s Needed.
					</h1>
					<p className="mt-6 text-lg sm:text-xl text-gray-200 max-w-xl">
						NearBlood connects patients with verified NGOs and blood donors in their own area, and keeps every donation traceable.
					</p>

					<ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-200">
						{TRUST_POINTS.map((point) => (
							<li key={point} className="flex items-center gap-2">
								<CheckCircleFilled className="!text-green-400" /> {point}
							</li>
						))}
					</ul>
				</div>

				{/* Actions: the quick request form while requests are open (for anyone who can request), otherwise the role cards */}
				<div className="lg:col-span-5">
					{requestsEnabled && !requester.hidden ? (
						<>
							<QuickRequestForm />
							<div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
								{actions
									.filter((action) => action.key !== "user")
									.map((action) => (
										<button
											key={action.key}
											type="button"
											onClick={() => handleAction(action.key)}
											className="inline-flex items-center gap-1.5 !text-white/90 hover:!text-white underline-offset-4 hover:underline cursor-pointer">
											{action.icon} {action.title}
										</button>
									))}
							</div>
						</>
					) : (
						<div className="rounded-2xl bg-white p-5 sm:p-6 shadow-2xl">
							<div className="font-display text-xl font-semibold text-ink">{signedIn ? "Welcome Back" : "How Can We Help?"}</div>
							<p className="text-sm text-gray-500 mt-1 mb-5">{signedIn ? "Pick up where you left off." : "Choose what you'd like to do. It takes a minute with your Google account."}</p>
							<div className="space-y-3">
								{actions.map((action) => (
									<button
										key={action.key}
										type="button"
										onClick={() => handleAction(action.key)}
										className={`group w-full flex items-center gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer ${
											action.primary
												? "border-brand bg-brand text-white hover:bg-brand-dark hover:border-brand-dark"
												: "border-gray-200 bg-white text-ink hover:border-brand hover:shadow-md"
										}`}>
										<span
											className={`h-11 w-11 shrink-0 rounded-full flex items-center justify-center text-lg ${action.primary ? "bg-white/15 text-white" : "bg-brand-soft text-brand"}`}>
											{action.icon}
										</span>
										<span className="min-w-0 flex-1">
											<span className="flex items-center gap-2 flex-wrap">
												<span className={`font-semibold ${action.primary ? "text-white" : "text-ink"}`}>{action.title}</span>
												{action.badge && <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">{action.badge}</span>}
											</span>
											<span className={`block text-sm mt-0.5 ${action.primary ? "text-red-50" : "text-gray-500"}`}>{action.text}</span>
										</span>
										<ArrowRightOutlined
											className={`shrink-0 transition-transform group-hover:translate-x-1 ${action.primary ? "text-white" : "text-gray-400 group-hover:text-brand"}`}
										/>
									</button>
								))}
							</div>
						</div>
					)}
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
