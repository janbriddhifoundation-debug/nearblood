"use client";
import {DashboardOutlined, DownOutlined, GoogleOutlined, LoadingOutlined, LogoutOutlined, UserOutlined} from "@ant-design/icons";
import {Avatar, Button, Dropdown} from "antd";
import React, {useEffect, useState} from "react";

import {signOut, useSession} from "next-auth/react";
import {useSignIn} from "@/hooks/useSignIn";
import Link from "next/link";
import {useRouter} from "next/navigation";
import Show from "./Show";
import RoleSelectModal from "./RoleSelectModal";
import axios from "axios";
import {getDashboardPath, isPersonalRole, TRole} from "@/utils/roleRoutes";
import {accountLabel} from "@/data/PhoneLogin";
import {getLinkedNgoId, getRequestFormPath} from "@/utils/requestLink";

// Sign-in / account controls for the public header. "stacked" is the full-width layout used in the mobile menu.
const AuthButtons = ({variant = "header"}: {variant?: "header" | "stacked"}) => {
	const {status, data: session} = useSession();
	const router = useRouter();
	const startSignIn = useSignIn();
	const [showRoleModal, setShowRoleModal] = useState(false);
	const [intentRole, setIntentRole] = useState<TRole | undefined>(undefined);
	const dashboardPath = getDashboardPath(session?.user?.role);

	// Full reload so the session picks up the new role, then middleware routes to the right onboarding step
	const handleRoleUpdated = (role: TRole) => {
		const linkedNgo = getLinkedNgoId(window.location.pathname);
		window.location.href = role === "user" && linkedNgo ? getRequestFormPath(linkedNgo) : getDashboardPath(role);
	};

	useEffect(() => {
		if (status !== "authenticated") return;
		const intent = new URLSearchParams(window.location.search).get("intent");
		const role = session?.user?.role;

		// Home page quick request: someone who needs blood skips the role picker and continues on the full form
		if (intent === "request") {
			// ngo = came from that NGO's own request link
			const formPath = getRequestFormPath(new URLSearchParams(window.location.search).get("ngo"));
			if (!role) {
				axios
					.post("/api/auth/upsert-user", {role: "user"})
					.then(({data}) => (window.location.href = isPersonalRole(data.user?.role) ? formPath : getDashboardPath(data.user?.role)))
					.catch(() => setShowRoleModal(true));
			} else if (isPersonalRole(role)) {
				router.replace(formPath);
			}
			return;
		}

		// Workplace invite (/workplace/<code>): employees join as donors, so set that up and stay on the invite page
		if (intent === "workplace") {
			const cleanUrl = window.location.pathname;
			if (!role) {
				axios
					.post("/api/auth/upsert-user", {role: "donor"})
					.then(() => (window.location.href = cleanUrl))
					.catch(() => setShowRoleModal(true));
			} else {
				router.replace(cleanUrl);
			}
			return;
		}

		if (!role) {
			// Home page CTAs sign in with ?intent=<role> so the right role is preselected
			if (intent === "donor" || intent === "user" || intent === "ngo" || intent === "company") {
				setIntentRole(intent);
			}
			setShowRoleModal(true);
		}
	}, [session?.user?.role, status, router]);

	const stacked = variant === "stacked";

	return (
		<>
			<Show IF={status === "loading"}>
				<Button icon={<LoadingOutlined />} className={stacked ? "w-full" : ""} disabled>
					Loading
				</Button>
			</Show>

			<Show IF={!session && status !== "loading"}>
				<Button icon={<GoogleOutlined />} onClick={() => startSignIn()} type="primary" className={stacked ? "w-full !h-11" : ""}>
					Sign In
				</Button>
			</Show>

			<Show IF={!!session && status === "authenticated"}>
				{stacked ? (
					<div className="flex flex-col gap-3">
						<div className="flex items-center gap-3">
							<Avatar src={session?.user?.image || undefined} icon={<UserOutlined />} />
							<div className="min-w-0">
								<div className="font-medium text-ink truncate">{session?.user?.name}</div>
								<div className="text-xs text-gray-500 truncate">{accountLabel(session?.user?.email)}</div>
							</div>
						</div>
						<Link href={dashboardPath}>
							<Button type="primary" icon={<DashboardOutlined />} disabled={!session?.user?.role} className="w-full !h-11">
								Dashboard
							</Button>
						</Link>
						<Button icon={<LogoutOutlined />} onClick={() => signOut()} className="w-full">
							Log Out
						</Button>
					</div>
				) : (
					<div className="flex items-center gap-2">
						<Link href={dashboardPath} className="hidden md:block">
							<Button type="primary" icon={<DashboardOutlined />} disabled={!session?.user?.role}>
								Dashboard
							</Button>
						</Link>
						<Dropdown
							trigger={["click"]}
							placement="bottomRight"
							menu={{
								items: [
									{key: "who", label: <div className="max-w-[220px]"><div className="font-medium text-ink truncate">{session?.user?.name}</div><div className="text-xs text-gray-500 truncate">{accountLabel(session?.user?.email)}</div></div>, disabled: true},
									{type: "divider"},
									{key: "dashboard", icon: <DashboardOutlined />, label: "Dashboard", disabled: !session?.user?.role},
									{key: "logout", icon: <LogoutOutlined />, label: "Log Out", danger: true},
								],
								onClick: ({key}) => (key === "logout" ? signOut() : key === "dashboard" ? router.push(dashboardPath) : undefined),
							}}>
							<button type="button" className="flex items-center gap-1.5 rounded-full p-0.5 pr-2 hover:bg-gray-100 transition-colors cursor-pointer" aria-label="Account Menu">
								<Avatar size={34} src={session?.user?.image || undefined} icon={<UserOutlined />} />
								<DownOutlined className="text-[10px] text-gray-500" />
							</button>
						</Dropdown>
					</div>
				)}

				<RoleSelectModal isOpen={showRoleModal} defaultRole={intentRole} onRoleUpdated={handleRoleUpdated} />
			</Show>
		</>
	);
};

export default AuthButtons;
