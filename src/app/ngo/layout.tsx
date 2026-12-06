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

	const menuItems = [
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
			label: "Donation Verification",
		},
		{
			key: "/ngo/certificate-management",
			icon: <SafetyCertificateOutlined />,
			label: "Certificates",
		},
		{
			key: "/ngo/blood-donation-events",
			icon: <CalendarOutlined />,
			label: "Blood Donation Events",
		},
		{
			key: "/ngo/reports-analytics",
			icon: <BarChartOutlined />,
			label: "Reports & Analytics",
		},
		{
			key: "/ngo/donations",
			icon: <WalletOutlined />,
			label: "Donations & Payouts",
		},
		{
			key: "/ngo/impact-dashboard",
			icon: <FundOutlined />,
			label: "Impact",
		},
		{
			key: "/ngo/communication-notification",
			icon: <MessageOutlined />,
			label: "Communication",
		},
		{
			key: "/ngo/profile-settings",
			icon: <SettingOutlined />,
			label: "Profile & Settings",
		},
		{
			key: "/ngo/support-helpdesk",
			icon: <CustomerServiceOutlined />,
			label: "Support & Helpdesk",
		},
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
