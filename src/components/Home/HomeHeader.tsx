"use client";

import React, {useEffect, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {Button, Drawer, Grid, message} from "antd";
import {HeartFilled, MenuOutlined} from "@ant-design/icons";
import AuthButtons from "@/components/AuthButtons";
import LocationButton from "@/components/Home/LocationButton";
import {BRAND_ASSETS} from "@/data/Brand";
import {useJoinAs, useJoinCta} from "@/hooks/useJoinAs";

// Only the main tasks live in the header; About, Verify a certificate, FAQ and legal pages are in the footer.
// Absolute paths with hashes so the menu works from every public page.
export const HOME_NAV = [
	{href: "/#how-it-works", label: "How It Works"},
	{href: "/ngos", label: "NGOs"},
	{href: "/for-donors", label: "Donate Blood"},
	{href: "/for-ngos", label: "For NGOs"},
	{href: "/for-companies", label: "For Companies"},
];

const HomeHeader = ({requestsEnabled = false}: {requestsEnabled?: boolean}) => {
	const [menuOpen, setMenuOpen] = useState(false);
	const joinAs = useJoinAs();
	// NGO and admin accounts can't request blood, so the header doesn't offer it to them
	const showRequest = !useJoinCta()("user").hidden;
	// Same behaviour as the "Request blood" card on the home page
	const requestBlood = () => {
		setMenuOpen(false);
		if (!requestsEnabled) {
			message.info("Blood requests open soon. NGOs and donors can join now.");
			return;
		}
		joinAs("user");
	};
	// AuthButtons holds the "choose your role" pop-up, so it must be mounted exactly once
	const screens = Grid.useBreakpoint();
	const isMobile = screens.sm === false;
	// The drawer portal only exists in the browser; mounting it after hydration avoids a server/client mismatch
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);

	return (
		<header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
			<div className="max-w-7xl mx-auto flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-16">
				<Link href="/" aria-label="NearBlood Home" className="flex-none">
					<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[140px] sm:w-[160px] h-auto" priority />
				</Link>

				<nav className="hidden xl:flex items-center gap-6" aria-label="Main">
					{showRequest && (
						<button type="button" onClick={requestBlood} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark cursor-pointer">
							<HeartFilled /> Request Blood
						</button>
					)}
					{HOME_NAV.map((item) => (
						<Link key={item.href} href={item.href} className="text-sm font-medium !text-gray-700 hover:!text-brand">
							{item.label}
						</Link>
					))}
				</nav>

				<div className="flex items-center gap-2">
					<LocationButton compact />
					{!isMobile && <AuthButtons />}
					<Button type="text" className="xl:!hidden" icon={<MenuOutlined className="text-lg" />} onClick={() => setMenuOpen(true)} aria-label="Open Menu" />
				</div>
			</div>

			{mounted && (
				<Drawer title="Menu" placement="right" open={menuOpen} onClose={() => setMenuOpen(false)} width={280} forceRender>
					<nav className="flex flex-col gap-1" aria-label="Mobile">
						{showRequest && (
							<button type="button" onClick={requestBlood} className="py-3 px-2 rounded-lg text-base font-semibold text-left text-brand hover:bg-gray-50 inline-flex items-center gap-2 cursor-pointer">
								<HeartFilled /> Request Blood
							</button>
						)}
						{HOME_NAV.map((item) => (
							<a key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="py-3 px-2 rounded-lg text-base font-medium !text-gray-800 hover:bg-gray-50">
								{item.label}
							</a>
						))}
					</nav>
					{isMobile && (
						<div className="mt-6 pt-6 border-t border-gray-100">
							<AuthButtons variant="stacked" />
						</div>
					)}
				</Drawer>
			)}
		</header>
	);
};

export default HomeHeader;
