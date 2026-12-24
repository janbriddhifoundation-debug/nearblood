"use client";

import React, {useEffect, useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {HeartFilled} from "@ant-design/icons";
import {useJoinCta} from "@/hooks/useJoinAs";
import {getLinkedNgoId} from "@/utils/requestLink";

// Phones: a "Request Blood" bar fixed to the bottom of public pages, so it's always one tap away.
// On the home page it appears once the hero form has scrolled out of view.
const StickyRequestButton = ({requestsEnabled}: {requestsEnabled: boolean}) => {
	const pathname = usePathname();
	const isHome = pathname === "/";
	// The donor and NGO landing pages have their own sticky "Register" bar
	const isJoinLanding = pathname === "/for-donors" || pathname === "/for-ngos";
	// An NGO's own request page: requests from there go to that NGO, not to everyone nearby
	const isNgoRequest = !!getLinkedNgoId(pathname);
	// A donor answering "Can you donate?"
	const isDonorAnswer = pathname.startsWith("/respond/");
	const hidden = useJoinCta()("user").hidden;
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		if (!isHome) return;
		const onScroll = () => setScrolled(window.scrollY > 900);
		onScroll();
		window.addEventListener("scroll", onScroll, {passive: true});
		return () => window.removeEventListener("scroll", onScroll);
	}, [isHome]);

	if (!requestsEnabled || hidden || isJoinLanding || isNgoRequest || isDonorAnswer || (isHome && !scrolled)) return null;

	return (
		<>
			{/* Room at the bottom of the page so the bar never covers the footer */}
			<div className="h-20 md:hidden" aria-hidden />
			<div className="md:hidden fixed inset-x-0 bottom-0 z-40 p-3 bg-white/95 backdrop-blur border-t border-gray-200 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
				<Link href="/#request" className="flex items-center justify-center gap-2 h-12 rounded-xl !bg-brand !text-white font-semibold">
					<HeartFilled /> Request Blood
				</Link>
			</div>
		</>
	);
};

export default StickyRequestButton;
