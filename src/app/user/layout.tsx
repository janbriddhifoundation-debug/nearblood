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
		{key: "/user/request", icon: <FileTextOutlined />, label: "Request blood"},
		{key: "/user/upload-proof", icon: <UploadOutlined />, label: "Upload proof"},
		{key: "/user/donations", icon: <WalletOutlined />, label: "My donations"},
		{key: "/user/support", icon: <CustomerServiceOutlined />, label: "Help & support"},
		{type: "divider"},
		// Same account can also be a donor
		session?.user?.donorId ? {key: "/donor/dashboard", icon: <HeartOutlined />, label: "Donor dashboard"} : {key: "/donor/registration", icon: <HeartOutlined />, label: "Become a donor"},
	];

	return (
		<DashboardShell areaLabel="Requester" items={menuItems} userName={session?.user?.name} userImage={session?.user?.image} contentClassName="bg-white p-3">
			{children}
		</DashboardShell>
	);
};

export default UserLayout;
