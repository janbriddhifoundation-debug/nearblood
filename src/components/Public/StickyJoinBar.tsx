"use client";

import React, {useEffect, useState} from "react";
import {Button} from "antd";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

// Phones: keeps the landing page's main button one tap away once the hero has scrolled out of view
const StickyJoinBar = ({target, label}: {target: "donor" | "ngo"; label: string}) => {
	const joinAs = useJoinAs();
	const cta = useJoinCta()(target);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const onScroll = () => setVisible(window.scrollY > 520);
		onScroll();
		window.addEventListener("scroll", onScroll, {passive: true});
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	if (cta.hidden) return null;

	return (
		<>
			{/* Room at the bottom of the page so the bar never covers the footer */}
			<div className="h-20 md:hidden" aria-hidden />
			<div
				className={`md:hidden fixed inset-x-0 bottom-0 z-40 p-3 bg-white/95 backdrop-blur border-t border-gray-200 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-200 ${visible ? "translate-y-0" : "translate-y-full"}`}>
				<Button type="primary" size="large" block className="!h-12 !font-semibold" onClick={() => joinAs(target)}>
					{cta.isDefault ? label : cta.label}
				</Button>
			</div>
		</>
	);
};

export default StickyJoinBar;
