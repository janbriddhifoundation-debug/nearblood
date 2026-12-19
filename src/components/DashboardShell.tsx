"use client";

import React, {useEffect, useMemo, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {signOut} from "next-auth/react";
import {useRouter} from "next-nprogress-bar";
import {Avatar, Button, Drawer, Dropdown, Layout, Menu, MenuProps} from "antd";
import {HomeOutlined, LogoutOutlined, MenuOutlined, UserOutlined} from "@ant-design/icons";
import NotificationBell from "@/components/NotificationBell";
import {BRAND_ASSETS} from "@/data/Brand";

const {Sider, Content, Header} = Layout;

type TMenuItem = NonNullable<MenuProps["items"]>[number];

interface DashboardShellProps {
	areaLabel: React.ReactNode; // shown under the logo: "NGO name", "Donor", "Moderator"...
	items: TMenuItem[];
	userName?: string | null;
	userImage?: string | null;
	contentClassName?: string;
	children: React.ReactNode;
}

const LOGOUT_KEY = "/logout";

// Longest menu key that prefixes the path, so detail pages keep their section highlighted
const findSelectedKey = (items: TMenuItem[], pathname: string) =>
	items
		.flatMap((item) => (item && "type" in item && item.type === "group" ? (item.children ?? []) : [item]))
		.map((item) => (item && "key" in item && typeof item.key === "string" ? item.key : null))
		.filter((key): key is string => !!key && key !== LOGOUT_KEY && (pathname === key || pathname.startsWith(`${key}/`)))
		.sort((a, b) => b.length - a.length)[0];

// Shared chrome for every dashboard: sticky sidebar on desktop, drawer on mobile, header with bell and account menu
const DashboardShell: React.FC<DashboardShellProps> = ({areaLabel, items, userName, userImage, contentClassName = "bg-white", children}) => {
	const router = useRouter();
	const pathname = usePathname();
	const [drawerOpen, setDrawerOpen] = useState(false);

	const menuItems = useMemo<TMenuItem[]>(() => [...items, {type: "divider"}, {key: LOGOUT_KEY, icon: <LogoutOutlined />, label: "Log Out", danger: true}], [items]);
	const selectedKey = findSelectedKey(items, pathname);

	// Name the browser tab after the open page, so several dashboard tabs can be told apart
	useEffect(() => {
		const flat = items.flatMap((item) => (item && "type" in item && item.type === "group" ? (item.children ?? []) : [item]));
		const current = flat.find((item) => item && "key" in item && item.key === selectedKey);
		const label = current && "label" in current && typeof current.label === "string" ? current.label : null;
		if (!label) return;
		// Next.js streams the site-wide title in after render, so put ours back whenever it changes
		const title = `${label} · ${areaLabel} · NearBlood`;
		const apply = () => {
			if (document.title !== title) document.title = title;
		};
		apply();
		const observer = new MutationObserver(apply);
		observer.observe(document.head, {childList: true, subtree: true, characterData: true});
		return () => observer.disconnect();
	}, [items, selectedKey, areaLabel, pathname]);

	const handleMenuClick = ({key}: {key: string}) => {
		setDrawerOpen(false);
		if (key === LOGOUT_KEY) {
			signOut({callbackUrl: "/"});
		} else {
			router.push(key);
		}
	};

	const brand = (
		<div className="px-5 pt-5 pb-4">
			<Link href="/" aria-label="NearBlood Home">
				<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[140px] h-auto" priority />
			</Link>
			<div className="mt-3 inline-flex max-w-full items-center rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
				<span className="truncate">{areaLabel}</span>
			</div>
		</div>
	);
	const menu = <Menu mode="inline" className="nb-side-menu !border-none !bg-transparent px-2 pb-4" selectedKeys={selectedKey ? [selectedKey] : []} items={menuItems} onClick={handleMenuClick} />;

	const accountItems: MenuProps["items"] = [
		{key: "name", label: <div className="font-medium text-ink max-w-[200px] truncate">{userName}</div>, disabled: true},
		{type: "divider"},
		{key: "/", icon: <HomeOutlined />, label: "NearBlood Home Page"},
		{key: LOGOUT_KEY, icon: <LogoutOutlined />, label: "Log Out", danger: true},
	];

	return (
		<Layout className="min-h-screen">
			<Sider theme="light" width={264} className="max-lg:!hidden !sticky top-0 h-screen overflow-y-auto border-r border-gray-200">
				{brand}
				{menu}
			</Sider>

			<Drawer placement="left" width={280} open={drawerOpen} onClose={() => setDrawerOpen(false)} closable={false} styles={{body: {padding: 0}}}>
				{brand}
				{menu}
			</Drawer>

			<Layout>
				<Header className="!sticky top-0 z-20 !h-16 !leading-none !bg-white/95 backdrop-blur !px-4 sm:!px-6 flex items-center justify-between gap-3 border-b border-gray-200">
					<div className="flex items-center gap-2 min-w-0">
						<Button type="text" className="lg:!hidden" aria-label="Open Menu" icon={<MenuOutlined className="text-lg" />} onClick={() => setDrawerOpen(true)} />
						<Link href="/" className="lg:hidden" aria-label="NearBlood Home">
							<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[112px] h-auto" />
						</Link>
					</div>
					<div className="flex items-center gap-2 sm:gap-4">
						<NotificationBell />
						<Dropdown trigger={["click"]} placement="bottomRight" menu={{items: accountItems, onClick: handleMenuClick}}>
							<button type="button" className="flex items-center gap-2 rounded-full p-0.5 pr-1 sm:pr-3 hover:bg-gray-100 transition-colors cursor-pointer" aria-label="Account Menu">
								<Avatar size={36} icon={<UserOutlined />} src={userImage || undefined} alt={userName ?? "Account"} />
								<span className="hidden sm:inline max-w-[160px] truncate text-sm font-medium text-ink">{userName}</span>
							</button>
						</Dropdown>
					</div>
				</Header>
				<Content className={`min-w-0 ${contentClassName}`}>{children}</Content>
			</Layout>
		</Layout>
	);
};

export default DashboardShell;
