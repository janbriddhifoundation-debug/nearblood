"use client";

import React from "react";
import {usePathname} from "next/navigation";
import {useSession} from "next-auth/react";
import {MenuProps} from "antd";
import {CalendarOutlined, CustomerServiceOutlined, DashboardOutlined, HeartOutlined, HistoryOutlined, SafetyCertificateOutlined, UserOutlined} from "@ant-design/icons";
import DashboardShell from "@/components/DashboardShell";

const ONBOARDING_PATHS = ["/donor/registration", "/donor/awaiting-approval"];

const MENU_ITEMS: NonNullable<MenuProps["items"]> = [
	{key: "/donor/dashboard", icon: <DashboardOutlined />, label: "Dashboard"},
	{key: "/donor/donations", icon: <HistoryOutlined />, label: "My Blood Donations"},
	{key: "/donor/certificates", icon: <SafetyCertificateOutlined />, label: "Certificates"},
	{key: "/donor/camps", icon: <CalendarOutlined />, label: "Blood Camps"},
	{key: "/donor/profile", icon: <UserOutlined />, label: "Profile"},
	{key: "/donor/support", icon: <CustomerServiceOutlined />, label: "Help & Support"},
	{type: "divider"},
	{key: "/user/dashboard", icon: <HeartOutlined />, label: "Request Blood"},
];

const DonorLayout = ({children}: {children: React.ReactNode}) => {
	const pathname = usePathname();
	const {data: session} = useSession();

	if (ONBOARDING_PATHS.some((path) => pathname.startsWith(path))) {
		return <>{children}</>;
	}

	return (
		<DashboardShell areaLabel="Donor" items={MENU_ITEMS} userName={session?.user?.name} userImage={session?.user?.image} contentClassName="bg-gray-50">
			{children}
		</DashboardShell>
	);
};

export default DonorLayout;
