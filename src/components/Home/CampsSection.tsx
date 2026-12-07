"use client";

import React, {useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {useRouter} from "next/navigation";
import {useSession} from "next-auth/react";
import {useSignIn} from "@/hooks/useSignIn";
import {Button, Empty, Progress, Tag, message} from "antd";
import {CalendarOutlined, CheckOutlined, EnvironmentOutlined, StarFilled} from "@ant-design/icons";
import SectionHeading from "./SectionHeading";
import NgoLogo from "./NgoLogo";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {useJoinCta} from "@/hooks/useJoinAs";
import {isPersonalRole} from "@/utils/roleRoutes";

export type THomeCamp = {
	id: string;
	eventName: string;
	eventDate: string;
	venueName: string | null;
	imageUrl: string | null;
	donorsRequired: number | null;
	registeredDonors: number;
	status: string;
	isFeatured: boolean;
	organisationName: string | null;
	organisationLogoUrl: string | null;
	distanceKm?: number;
};

// RSVP = register the signed-in donor for the camp; guides everyone else to the right next step
function useCampRsvp() {
	const {data: session, status} = useSession();
	const router = useRouter();
	const startSignIn = useSignIn();
	const [savingId, setSavingId] = useState<string | null>(null);
	const [registered, setRegistered] = useState<Set<string>>(new Set());

	const rsvp = async (camp: THomeCamp) => {
		if (status !== "authenticated") {
			message.info("Sign in as a donor to RSVP");
			startSignIn("/?intent=donor");
			return;
		}

		const {role, donorId, donorStatus} = session.user;
		if (!isPersonalRole(role)) {
			message.info("Camp RSVPs are for donors. Please use a personal Google account.");
			return;
		}
		if (!donorId) {
			message.info("Complete your donor sign-up first, then RSVP from Blood camps.");
			router.push("/donor/registration");
			return;
		}
		if (donorStatus !== "APPROVED") {
			message.info("Your NGO still needs to approve your donor profile before you can RSVP.");
			return;
		}

		try {
			setSavingId(camp.id);
			await axios.post(`/api/v1/donor/camps/${camp.id}/registration`);
			setRegistered((prev) => new Set(prev).add(camp.id));
			message.success(`You're registered for ${camp.eventName}`);
		} catch (error) {
			const text = getErrorMessage(error);
			if (text.toLowerCase().includes("already registered")) setRegistered((prev) => new Set(prev).add(camp.id));
			message.info(text);
		} finally {
			setSavingId(null);
		}
	};

	return {rsvp, savingId, registered};
}

const CampsSection = ({camps, isNearby}: {camps: THomeCamp[]; isNearby: boolean}) => {
	const {rsvp, savingId, registered} = useCampRsvp();
	// NGO and admin accounts can't RSVP, so they just see the camp details
	const canRsvp = !useJoinCta()("donor").hidden;

	return (
		<section id="camps" className="py-14 sm:py-20 scroll-mt-16">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading
					eyebrow="Blood Donation Camps"
					title={isNearby ? "Upcoming camps near you" : "Upcoming blood donation camps"}
					description="Organised by verified NGOs. RSVP so the organisers know how many donors to expect."
				/>

				{camps.length === 0 ? (
					<Empty description={isNearby ? "No camps scheduled near you yet" : "No upcoming camps right now"} />
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
						{camps.map((camp) => {
							const isRegistered = registered.has(camp.id);
							return (
								<article key={camp.id} className="rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-lg transition-shadow overflow-hidden flex flex-col">
									<div className="relative h-40 bg-gradient-to-br from-brand to-[#7a0f19]">
										{camp.imageUrl && (
											// eslint-disable-next-line @next/next/no-img-element
											<img src={camp.imageUrl} alt="" className="h-full w-full object-cover" />
										)}
										<div className="absolute top-3 left-3 rounded-xl bg-white px-3 py-1.5 text-center shadow">
											<div className="text-[11px] font-semibold uppercase text-brand">{dayjs(camp.eventDate).format("MMM")}</div>
											<div className="font-display text-xl font-bold leading-none text-ink">{dayjs(camp.eventDate).format("DD")}</div>
										</div>
										<div className="absolute top-3 right-3 flex gap-1">
											{camp.isFeatured && (
												<Tag color="gold" icon={<StarFilled />} className="!m-0">
													Featured
												</Tag>
											)}
											{camp.status === "ONGOING" && (
												<Tag color="green" className="!m-0">
													Today
												</Tag>
											)}
										</div>
									</div>

									<div className="p-5 flex flex-col flex-1">
										<h3 className="font-display text-lg font-semibold text-ink">{camp.eventName}</h3>
										<div className="flex items-center gap-2 mt-2">
											<NgoLogo name={camp.organisationName} logoUrl={camp.organisationLogoUrl} size={28} />
											<span className="text-sm text-gray-600 truncate">{camp.organisationName}</span>
										</div>
										<div className="mt-3 space-y-1 text-sm text-gray-600">
											<div className="flex items-center gap-2">
												<CalendarOutlined /> {dayjs(camp.eventDate).format("dddd, DD MMM YYYY")}
											</div>
											{camp.venueName && (
												<div className="flex items-start gap-2">
													<EnvironmentOutlined className="mt-1" />
													<span>
														{camp.venueName}
														{camp.distanceKm != null ? ` · ${camp.distanceKm} km away` : ""}
													</span>
												</div>
											)}
										</div>

										<div className="mt-4 flex-1">
											<div className="text-xs text-gray-500 mb-1">
												{camp.registeredDonors} registered{camp.donorsRequired ? ` of ${camp.donorsRequired} needed` : ""}
											</div>
											{camp.donorsRequired ? (
												<Progress
													percent={Math.min(100, Math.round((camp.registeredDonors / camp.donorsRequired) * 100))}
													showInfo={false}
													size="small"
													strokeColor="#E11D2E"
												/>
											) : null}
										</div>

										{canRsvp && (
											<Button
												type={isRegistered ? "default" : "primary"}
												block
												className="!mt-4 !h-10 !font-semibold"
												icon={isRegistered ? <CheckOutlined /> : undefined}
												loading={savingId === camp.id}
												disabled={isRegistered}
												onClick={() => rsvp(camp)}>
												{isRegistered ? "You're Going" : "RSVP"}
											</Button>
										)}
									</div>
								</article>
							);
						})}
					</div>
				)}
			</div>
		</section>
	);
};

export default CampsSection;
