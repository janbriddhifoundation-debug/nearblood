"use client";

import {useCallback, useEffect, useState} from "react";
import {usePathname} from "next/navigation";
import {signOut, useSession} from "next-auth/react";
import axios from "axios";
import {Spin} from "antd";
import {CalendarOutlined, DashboardOutlined, HeartOutlined, SettingOutlined, TeamOutlined} from "@ant-design/icons";
import {useUserStore} from "@/stores/useUserStore";
import DashboardShell from "@/components/DashboardShell";

const MENU_ITEMS = [
	{key: "/company/dashboard", icon: <DashboardOutlined />, label: "Dashboard"},
	{key: "/company/employees", icon: <TeamOutlined />, label: "Employees"},
	{key: "/company/camps", icon: <CalendarOutlined />, label: "Office Camps"},
	{key: "/company/support-us", icon: <HeartOutlined />, label: "CSR & Donations"},
	{key: "/company/profile", icon: <SettingOutlined />, label: "Company Profile"},
];

export default function CompanyLayout({children}: {children: React.ReactNode}) {
	const {status} = useSession();
	const pathname = usePathname();
	const user = useUserStore((state) => state.user);
	const setUser = useUserStore((state) => state.setUser);
	const [loading, setLoading] = useState(false);

	const fetchUser = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/get-me");
			setUser(data.user);
		} catch {
			signOut({callbackUrl: "/"});
		} finally {
			setLoading(false);
		}
	}, [setUser]);

	useEffect(() => {
		if (status === "authenticated" && !user) fetchUser();
		else if (status === "unauthenticated") signOut({callbackUrl: "/"});
	}, [status, user, fetchUser]);

	if (status === "loading" || loading) {
		return (
			<div className="p-4 flex flex-col gap-4 items-center justify-center h-screen">
				<Spin />
				<span>Loading</span>
			</div>
		);
	}

	if (["/company/awaiting-approval", "/company/registration"].includes(pathname)) return <>{children}</>;

	return (
		<DashboardShell areaLabel={user?.company?.name ?? "Company"} items={MENU_ITEMS} userName={user?.name} userImage={user?.image} contentClassName="bg-white p-3 sm:p-6">
			{children}
		</DashboardShell>
	);
}
