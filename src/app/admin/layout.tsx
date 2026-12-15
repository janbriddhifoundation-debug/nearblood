"use client";

import {useEffect, useState, useCallback} from "react";
import {useSession, signOut} from "next-auth/react";
import axios from "axios";
import {useUserStore} from "@/stores/useUserStore";
import DashboardShell from "@/components/DashboardShell";
import {ADMIN_PAGE_PERMISSIONS, getStaffRole, hasAdminPermission, STAFF_ROLES} from "@/utils/adminPermissions";
import {Spin} from "antd";
import {
	DashboardOutlined,
	GlobalOutlined,
	WalletOutlined,
	UserOutlined,
	TeamOutlined,
	SettingOutlined,
	BarChartOutlined,
	CalendarOutlined,
	SafetyCertificateOutlined,
	AuditOutlined,
	ProfileOutlined,
	DatabaseOutlined,
	CustomerServiceOutlined,
	FundOutlined,
	BankOutlined,
} from "@ant-design/icons";

export default function AdminLayout({children}: {children: React.ReactNode}) {
	const {status} = useSession();

	const user = useUserStore((state) => state.user);
	const setUser = useUserStore((state) => state.setUser);
	const [loading, setLoading] = useState(false);

	const menuItems = [
		{
			key: "/admin/dashboard",
			icon: <DashboardOutlined />,
			label: "Dashboard",
		},
		{
			key: "/admin/blood-request-monitoring",
			icon: <FundOutlined />,
			label: "Blood Requests",
		},
		{
			key: "/admin/ngo-management",
			icon: <TeamOutlined />,
			label: "NGOs",
		},
		{
			key: "/admin/company-management",
			icon: <BankOutlined />,
			label: "Companies",
		},
		{
			key: "/admin/user-management",
			icon: <UserOutlined />,
			label: "Users",
		},
		{
			key: "/admin/donor-donation-oversight",
			icon: <AuditOutlined />,
			label: "Donors & Donations",
		},
		{
			key: "/admin/proof-verification",
			icon: <SafetyCertificateOutlined />,
			label: "Donation Proofs",
		},
		{
			key: "/admin/certificates-branding",
			icon: <ProfileOutlined />,
			label: "Certificates & Branding",
		},
		{
			key: "/admin/events-management",
			icon: <CalendarOutlined />,
			label: "Blood Camps",
		},
		{
			key: "/admin/payments",
			icon: <WalletOutlined />,
			label: "Payments & Payouts",
		},
		{
			key: "/admin/site-content",
			icon: <GlobalOutlined />,
			label: "Site Content",
		},
		{
			key: "/admin/reports-analytics",
			icon: <BarChartOutlined />,
			label: "Reports & Analytics",
		},
		{
			key: "/admin/setting-configuration",
			icon: <SettingOutlined />,
			label: "Settings",
		},
		{
			key: "/admin/logs",
			icon: <DatabaseOutlined />,
			label: "Activity Log",
		},
		{
			key: "/admin/staff-management",
			icon: <TeamOutlined />,
			label: "Staff",
		},
		{
			key: "/admin/support-grievance",
			icon: <CustomerServiceOutlined />,
			label: "Support Tickets",
		},
	];

	// Staff only see the pages their role allows (APIs enforce the same permissions)
	const visibleMenuItems = menuItems.filter((item) => {
		const permission = ADMIN_PAGE_PERMISSIONS[item.key];
		return !permission || hasAdminPermission(user ? {role: user.role, staffRole: user.staffRole} : null, permission);
	});
	const staffRoleLabel = STAFF_ROLES.find((role) => role.value === getStaffRole(user?.staffRole))?.label ?? "Admin";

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

	return (
		<DashboardShell areaLabel={staffRoleLabel} items={visibleMenuItems} userName={user?.name} userImage={user?.image} contentClassName="bg-white p-3 sm:p-6">
			{children}
		</DashboardShell>
	);
}
