"use client";

import React from "react";
import {useSession} from "next-auth/react";
import {MenuProps} from "antd";
import {CustomerServiceOutlined, DashboardOutlined, FileTextOutlined, HeartOutlined, UploadOutlined, WalletOutlined} from "@ant-design/icons";
import DashboardShell from "@/components/DashboardShell";

const UserLayout = ({children}: {children: React.ReactNode}) => {
	const {data: session} = useSession();

	const menuItems: NonNullable<MenuProps["items"]> = [
		{key: "/user/dashboard", icon: <DashboardOutlined />, label: "Dashboard"},
		{key: "/user/request", icon: <FileTextOutlined />, label: "Request Blood"},
		{key: "/user/upload-proof", icon: <UploadOutlined />, label: "Upload Donation Proof"},
		{key: "/user/donations", icon: <WalletOutlined />, label: "My Thank-You Donations"},
		{key: "/user/support", icon: <CustomerServiceOutlined />, label: "Help & Support"},
		{type: "divider"},
		// Same account can also be a donor
		session?.user?.donorId ? {key: "/donor/dashboard", icon: <HeartOutlined />, label: "Donor Dashboard"} : {key: "/donor/registration", icon: <HeartOutlined />, label: "Become a Donor"},
	];

	return (
		<DashboardShell areaLabel="Blood Requests" items={menuItems} userName={session?.user?.name} userImage={session?.user?.image} contentClassName="bg-white p-3">
			{children}
		</DashboardShell>
	);
};

export default UserLayout;
