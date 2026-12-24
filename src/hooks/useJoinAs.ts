"use client";

import {useCallback} from "react";
import {useSession} from "next-auth/react";
import {useSignIn} from "@/hooks/useSignIn";
import {useRouter} from "next/navigation";
import {message} from "antd";
import {getDashboardPath, isPersonalRole} from "@/utils/roleRoutes";
import {getLinkedNgoId, getNgoRequestSignInPath, getRequestFormPath} from "@/utils/requestLink";
import {trackPixelOnce} from "@/utils/metaPixel";
import {NGO_PIXEL_EVENTS} from "@/data/PixelEvents";

export type TJoinTarget = "donor" | "ngo" | "user" | "company";

// What a join CTA should say for the signed-in person. hidden = the action doesn't apply to this account;
// isDefault = nothing account-specific to say, so callers may keep their own signed-out wording.
export type TJoinCta = {label: string; text?: string; hidden: boolean; isDefault?: boolean};

const SIGNED_OUT: Record<TJoinTarget, TJoinCta> = {
	donor: {label: "Register as a Donor", text: "Join a verified NGO near you. They call only when your group is needed.", hidden: false, isDefault: true},
	ngo: {label: "Register Your NGO", text: "Get requests from your area, manage donors and run camps.", hidden: false, isDefault: true},
	user: {label: "Request Blood", text: "For a patient in hospital. Verified NGOs near the hospital find donors.", hidden: false, isDefault: true},
	company: {label: "Register Your Company", text: "Run a free blood donor programme for your employees.", hidden: false, isDefault: true},
};

// Role-aware labels for the public "Register as a donor" / "Register your NGO" CTAs
export function useJoinCta() {
	const {data: session, status} = useSession();
	const user = session?.user;

	return useCallback(
		(target: TJoinTarget): TJoinCta => {
			const base = SIGNED_OUT[target];
			if (status !== "authenticated" || !user?.role) return base;
			const role = user.role;

			if (target === "user") return isPersonalRole(role) ? base : {...base, hidden: true};

			if (target === "donor") {
				if (!isPersonalRole(role)) return {...base, hidden: true};
				switch (user.donorStatus) {
					case "APPROVED":
						return {label: "Go to Donor Dashboard", text: "See requests, your donations and certificates.", hidden: false};
					case "PENDING":
						return {label: "View Donor Application", text: "Your NGO is reviewing your details. Check the status here.", hidden: false};
					case "REJECTED":
						return {label: "Apply Again as a Donor", text: "Update your details or choose another NGO.", hidden: false};
					default:
						return {label: "Complete Donor Registration", text: "Finish your donor profile and choose an NGO near you.", hidden: false};
				}
			}

			if (target === "company") {
				if (role !== "company") return {...base, hidden: true};
				if (user.isApprovedCompany) return {label: "Go to Company Dashboard", text: "Invite link, employees and donations.", hidden: false};
				return {label: "Check Company Application", text: "Finish your registration or see its approval status.", hidden: false};
			}

			if (role !== "ngo") return {...base, hidden: true};
			if (user.isApprovedNgo) return {label: "Go to NGO Dashboard", text: "Requests, donors, camps and certificates in one place.", hidden: false};
			// organisationId is only set after approval, so a pending NGO looks the same as one still registering
			return {label: "Check NGO Application", text: "Finish your registration or see its approval status.", hidden: false};
		},
		[status, user?.role, user?.donorStatus, user?.isApprovedNgo, user?.isApprovedCompany],
	);
}

// Public CTAs ("Become a donor", "Register NGO"): signs in if needed (preselecting the role),
// then sends the person to the right place for the account they already have.
export function useJoinAs() {
	const {data: session, status} = useSession();
	const router = useRouter();
	const startSignIn = useSignIn();

	return useCallback(
		(target: TJoinTarget) => {
			if (status !== "authenticated") {
				// Requesting blood starts on the home page quick request form (it signs in once the basics are filled)
				if (target === "user") {
					const linkedNgo = getLinkedNgoId(window.location.pathname);
					if (linkedNgo) {
						startSignIn(getNgoRequestSignInPath(linkedNgo));
						return;
					}
					const form = window.location.pathname === "/" ? document.getElementById("request") : null;
					if (form) form.scrollIntoView({behavior: "smooth", block: "start"});
					else router.push("/#request");
					return;
				}
				// Ads optimise on this: the first sign of interest before the sign-in step (same key as reaching the NGO form)
				if (target === "ngo") {
					const sent = [trackPixelOnce("ngo-form", "Lead", {content_name: "ngo_register_click"}), trackPixelOnce("ngo-start", NGO_PIXEL_EVENTS.start, {page: window.location.pathname}, {custom: true})];
					void Promise.all(sent).then(() => startSignIn(`/?intent=${target}`));
				}
				else startSignIn(`/?intent=${target}`);
				return;
			}

			const role = session?.user?.role;

			if (!role) {
				// Role pop-up is already open on the page
				message.info("Please choose your role to continue");
				return;
			}

			if (target === "user") {
				if (isPersonalRole(role)) {
					const linkedNgo = getLinkedNgoId(window.location.pathname);
					router.push(linkedNgo ? getRequestFormPath(linkedNgo) : "/user/request");
				} else {
					message.info("Please sign in with a personal Google account to request blood.");
				}
				return;
			}

			if (target === "donor") {
				if (isPersonalRole(role)) {
					router.push("/donor/dashboard");
				} else {
					message.info("NGO and admin accounts can't register as donors. Please sign in with a personal Google account to donate.");
				}
				return;
			}

			if (target === "company") {
				if (role === "company") {
					router.push("/company/dashboard");
				} else {
					message.info("This account isn't a company account. Please sign in with your work Google account to register your company.");
					router.push(getDashboardPath(role));
				}
				return;
			}

			if (role === "ngo") {
				router.push("/ngo/dashboard");
			} else {
				message.info("This account is a personal account. Please sign in with your organisation's Google account to register an NGO.");
				router.push(getDashboardPath(role));
			}
		},
		[router, session?.user?.role, status, startSignIn],
	);
}
