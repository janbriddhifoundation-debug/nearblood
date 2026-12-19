"use client";

import {useEffect, useState, useCallback} from "react";
import {usePathname} from "next/navigation";
import {useSession, signOut} from "next-auth/react";
import axios from "axios";
import {useUserStore} from "@/stores/useUserStore";
import DashboardShell from "@/components/DashboardShell";
import {Spin} from "antd";
import {
	WalletOutlined,
	DashboardOutlined,
	FileTextOutlined,
	UsergroupAddOutlined,
	SafetyCertificateOutlined,
	CalendarOutlined,
	BarChartOutlined,
	FundOutlined,
	MessageOutlined,
	SettingOutlined,
	CustomerServiceOutlined,
	AuditOutlined,
	ReadOutlined,
} from "@ant-design/icons";

export default function NgoLayout({children}: {children: React.ReactNode}) {
	const {status} = useSession();
	const pathname = usePathname();

	const user = useUserStore((state) => state.user);
	const setUser = useUserStore((state) => state.setUser);
	const [loading, setLoading] = useState(false);

	const allItems = [
		{
			key: "/ngo/dashboard",
			icon: <DashboardOutlined />,
			label: "Dashboard",
		},
		{
			key: "/ngo/guide",
			icon: <ReadOutlined />,
			label: "Guide",
		},
		{
			key: "/ngo/requests",
			icon: <FileTextOutlined />,
			label: "Blood Requests",
		},
		{
			key: "/ngo/donors",
			icon: <UsergroupAddOutlined />,
			label: "Donors",
		},
		{
			key: "/ngo/donation-verification",
			icon: <AuditOutlined />,
			label: "Confirm Donations",
		},
		{
			key: "/ngo/certificate-management",
			icon: <SafetyCertificateOutlined />,
			label: "Certificates",
		},
		{
			key: "/ngo/blood-donation-events",
			icon: <CalendarOutlined />,
			label: "Blood Camps",
		},
		{
			key: "/ngo/reports-analytics",
			icon: <BarChartOutlined />,
			label: "Reports",
		},
		{
			key: "/ngo/donations",
			icon: <WalletOutlined />,
			label: "Donations Received",
		},
		{
			key: "/ngo/impact-dashboard",
			icon: <FundOutlined />,
			label: "Your Impact",
		},
		{
			key: "/ngo/communication-notification",
			icon: <MessageOutlined />,
			label: "Message Donors",
		},
		{
			key: "/ngo/profile-settings",
			icon: <SettingOutlined />,
			label: "NGO Profile",
		},
		{
			key: "/ngo/support-helpdesk",
			icon: <CustomerServiceOutlined />,
			label: "Help & Support",
		},
	];
	// Grouped so the 13 pages are easy to scan
	const pick = (...keys: string[]) => allItems.filter((item) => keys.includes(item.key));
	const menuItems = [
		...pick("/ngo/dashboard", "/ngo/guide"),
		{type: "group" as const, key: "g-blood", label: "Blood", children: pick("/ngo/requests", "/ngo/donation-verification", "/ngo/certificate-management", "/ngo/blood-donation-events")},
		{type: "group" as const, key: "g-donors", label: "Donors", children: pick("/ngo/donors", "/ngo/communication-notification")},
		{type: "group" as const, key: "g-money", label: "Money & Insights", children: pick("/ngo/donations", "/ngo/reports-analytics", "/ngo/impact-dashboard")},
		{type: "group" as const, key: "g-org", label: "Organisation", children: pick("/ngo/profile-settings", "/ngo/support-helpdesk")},
	];

	const fetchUser = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/get-me");
			setUser(data.user);
		} catch (err) {
			console.error("Error fetching user:", err);
			signOut({callbackUrl: "/"});
		} finally {
			setLoading(false);
		}
	}, [setUser]);

	useEffect(() => {
		if (status === "authenticated" && !user) {
			fetchUser();
		} else if (status === "unauthenticated") {
			signOut({callbackUrl: "/"});
		}
	}, [status, user, fetchUser]);

	if (status === "loading" || loading) {
		return (
			<div className="p-4 flex flex-col gap-4 items-center justify-center h-screen">
				<Spin />
				<span>Loading</span>
			</div>
		);
	}

	if (["/ngo/awaiting-approval", "/ngo/registration"].includes(pathname)) {
		return <>{children}</>;
	}

	return (
		<DashboardShell areaLabel={user?.organisation?.name ?? "NGO"} items={menuItems} userName={user?.name} userImage={user?.image} contentClassName="bg-white p-3 sm:p-6">
			{children}
		</DashboardShell>
	);
}
