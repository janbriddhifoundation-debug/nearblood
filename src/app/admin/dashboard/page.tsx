"use client";

import React, {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import axios from "axios";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {Alert, Button, Empty, Skeleton, message} from "antd";
import {
	AlertOutlined,
	BankOutlined,
	CheckCircleOutlined,
	ClockCircleOutlined,
	CustomerServiceOutlined,
	FileSearchOutlined,
	HeartOutlined,
	HistoryOutlined,
	RightOutlined,
	SafetyCertificateOutlined,
	TeamOutlined,
	UserOutlined,
	WalletOutlined,
} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import Show from "@/components/Show";
import {useUserStore} from "@/stores/useUserStore";
import {getErrorMessage} from "@/utils/getErrorMessage";

dayjs.extend(relativeTime);

type TOverview = {
	ngos: {approved: number; pending: number; pendingList: {id: string; name: string | null; type: string | null; createdAt: string | null}[]} | null;
	requests: {open: number; ongoing: number; awaitingClose: number; closed: number} | null;
	people: {donors: number; pendingDonors: number; users: number; certificates: number; waitingListDonors: number; unfinishedDonors: number} | null;
	money: {totalPaise: number; count: number; monthPaise: number} | null;
	queue: {requests: number | null; bankAccounts: number | null; proofs: number | null; tickets: number | null};
	activity: {id: string; summary: string; actorEmail: string | null; createdAt: string; entityType: string}[] | null;
};

type TQueueItem = {key: string; icon: React.ReactNode; label: string; count: number; href: string};

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", {maximumFractionDigits: 0})}`;

// Admin home: the numbers that matter, what's waiting on the team, and what happened recently
export default function AdminDashboardPage() {
	const user = useUserStore((state) => state.user);
	const [data, setData] = useState<TOverview | null>(null);
	const [loading, setLoading] = useState(true);

	const fetchOverview = useCallback(async () => {
		try {
			setLoading(true);
			const {data: response} = await axios.get("/api/v1/admin/dashboard/overview");
			setData(response.data);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		fetchOverview();
	}, [fetchOverview]);

	const firstName = user?.name?.split(" ")[0];
	const queueItems: TQueueItem[] = data
		? ([
				data.queue.requests !== null && {key: "requests", icon: <AlertOutlined />, label: "Blood Requests to Look At", count: data.queue.requests, href: "/admin/blood-request-monitoring?attention=1"},
				data.ngos && {key: "ngos", icon: <TeamOutlined />, label: "NGOs Waiting for Approval", count: data.ngos.pending, href: "/admin/ngo-management?status=pending"},
				!!data.people?.waitingListDonors && {key: "waitlist", icon: <ClockCircleOutlined />, label: "Donors Waiting for an NGO in Their Area", count: data.people.waitingListDonors, href: "/admin/donor-donation-oversight"},
				data.queue.bankAccounts !== null && {key: "bank", icon: <BankOutlined />, label: "NGO Bank Accounts to Verify", count: data.queue.bankAccounts, href: "/admin/payments"},
				data.queue.proofs !== null && {key: "proofs", icon: <FileSearchOutlined />, label: "Donation Proofs to Review", count: data.queue.proofs, href: "/admin/proof-verification"},
				data.queue.tickets !== null && {key: "tickets", icon: <CustomerServiceOutlined />, label: "Open Support Tickets", count: data.queue.tickets, href: "/admin/support-grievance"},
			] as (TQueueItem | false | null)[]).filter((item): item is TQueueItem => !!item)
		: [];
	const waiting = queueItems.reduce((sum, item) => sum + item.count, 0);

	return (
		<div className="dashboard-page">
			<PageHeader
				title={`Welcome back${firstName ? `, ${firstName}` : ""}`}
				description={`Here's how NearBlood is doing today, ${dayjs().format("dddd, D MMMM")}.`}
				actions={
					<Button onClick={fetchOverview} loading={loading}>
						Refresh
					</Button>
				}
			/>

			<Skeleton loading={loading && !data} active paragraph={{rows: 8}}>
				{data && (
					<>
						{/* Headline numbers */}
						<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
							<Show IF={!!data.ngos}>
								<StatCard icon={<TeamOutlined />} title="Verified NGOs" value={data.ngos?.approved ?? 0} hint={`${data.ngos?.pending ?? 0} waiting for approval`} href="/admin/ngo-management" />
							</Show>
							<Show IF={!!data.people}>
								<StatCard icon={<HeartOutlined />} title="Active Donors" value={data.people?.donors ?? 0} hint={`${data.people?.pendingDonors ?? 0} waiting for their NGO · ${data.people?.waitingListDonors ?? 0} on the waiting list · ${data.people?.unfinishedDonors ?? 0} didn't finish sign-up`} href="/admin/donor-donation-oversight" />
							</Show>
							<Show IF={!!data.requests}>
								<StatCard
									icon={<FileSearchOutlined />}
									title="Open Blood Requests"
									value={(data.requests?.open ?? 0) + (data.requests?.ongoing ?? 0)}
									hint={`${data.requests?.closed ?? 0} fulfilled so far`}
									href="/admin/blood-request-monitoring"
								/>
							</Show>
							<Show IF={!!data.money}>
								<StatCard icon={<WalletOutlined />} title="Donations to NGOs" value={rupees(data.money?.totalPaise ?? 0)} hint={`${rupees(data.money?.monthPaise ?? 0)} this month · ${data.money?.count ?? 0} ${data.money?.count === 1 ? "payment" : "payments"}`} href="/admin/payments" />
							</Show>
							<Show IF={!data.money && !!data.people}>
								<StatCard icon={<SafetyCertificateOutlined />} title="Certificates Issued" value={data.people?.certificates ?? 0} href="/admin/certificates-branding" />
							</Show>
						</div>

						<div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
							{/* What's waiting */}
							<section className="xl:col-span-2 rounded-xl border border-gray-200 bg-white">
								<div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
									<h2 className="text-base font-semibold text-ink m-0">Needs Your Attention</h2>
									<span className="text-sm text-gray-500">{waiting ? `${waiting} item${waiting === 1 ? "" : "s"}` : "All clear"}</span>
								</div>

								<ul className="divide-y divide-gray-100">
									{queueItems.map((item) => (
										<li key={item.key}>
											<Link href={item.href} className="flex items-center gap-4 px-5 py-3.5 hover:!bg-gray-50 !text-ink transition-colors">
												<span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${item.count ? "bg-brand-soft text-brand" : "bg-gray-100 text-gray-400"}`}>{item.icon}</span>
												<span className="flex-1 min-w-0 text-sm">{item.label}</span>
												{item.count ? <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">{item.count}</span> : <CheckCircleOutlined className="text-green-600" />}
												<RightOutlined className="text-xs text-gray-400" />
											</Link>
										</li>
									))}
								</ul>

								<Show IF={!!data.ngos?.pendingList.length}>
									<div className="px-5 pt-4 pb-5 border-t border-gray-100">
										<div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Newest NGO registrations</div>
										<div className="space-y-2">
											{data.ngos?.pendingList.map((ngo) => (
												<Link key={ngo.id} href={`/admin/ngo-management/${ngo.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3 hover:!border-brand !text-ink transition-colors">
													<span className="min-w-0">
														<span className="block font-medium truncate">{ngo.name ?? "Unnamed NGO"}</span>
														<span className="block text-xs text-gray-500">
															{ngo.type ?? "NGO"} · registered {ngo.createdAt ? dayjs(ngo.createdAt).fromNow() : "recently"}
														</span>
													</span>
													<span className="shrink-0 text-sm font-medium text-brand">Review</span>
												</Link>
											))}
										</div>
									</div>
								</Show>
							</section>

							{/* Requests + quick links */}
							<div className="space-y-6">
								<Show IF={!!data.requests}>
									<section className="rounded-xl border border-gray-200 bg-white p-5">
										<h2 className="text-base font-semibold text-ink m-0 mb-4">Blood Requests</h2>
										{[
											{label: "Waiting for Donors", value: data.requests?.open ?? 0},
											{label: "Donors Assigned", value: data.requests?.ongoing ?? 0},
											{label: "Proof Uploaded", value: data.requests?.awaitingClose ?? 0},
											{label: "Closed", value: data.requests?.closed ?? 0},
										].map((row) => (
											<div key={row.label} className="flex items-center justify-between py-2 text-sm border-b last:border-0 border-gray-100">
												<span className="text-gray-600">{row.label}</span>
												<span className="font-semibold text-ink">{row.value}</span>
											</div>
										))}
									</section>
								</Show>

								<Show IF={!!data.people}>
									<section className="rounded-xl border border-gray-200 bg-white p-5">
										<h2 className="text-base font-semibold text-ink m-0 mb-4">People</h2>
										<div className="flex items-center justify-between py-2 text-sm border-b border-gray-100">
											<span className="text-gray-600 flex items-center gap-2">
												<UserOutlined /> Accounts
											</span>
											<span className="font-semibold text-ink">{data.people?.users ?? 0}</span>
										</div>
										<div className="flex items-center justify-between py-2 text-sm">
											<span className="text-gray-600 flex items-center gap-2">
												<SafetyCertificateOutlined /> Certificates issued
											</span>
											<span className="font-semibold text-ink">{data.people?.certificates ?? 0}</span>
										</div>
									</section>
								</Show>
							</div>
						</div>

						{/* Recent activity */}
						<Show IF={!!data.activity}>
							<section className="mt-6 rounded-xl border border-gray-200 bg-white">
								<div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100">
									<h2 className="text-base font-semibold text-ink m-0 flex items-center gap-2">
										<HistoryOutlined /> Recent activity
									</h2>
									<Link href="/admin/logs" className="text-sm">
										View All
									</Link>
								</div>
								{data.activity?.length ? (
									<ul className="divide-y divide-gray-100">
										{data.activity.map((item) => (
											<li key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 px-5 py-3 text-sm">
												<span className="flex-1 min-w-0 text-ink">{item.summary}</span>
												<span className="text-xs text-gray-500 shrink-0">
													{item.actorEmail ?? "System"} · {dayjs(item.createdAt).fromNow()}
												</span>
											</li>
										))}
									</ul>
								) : (
									<Empty className="py-8" description="No activity yet" />
								)}
							</section>
						</Show>

						<Show IF={!data.ngos && !data.requests && !data.people && !data.money}>
							<Alert type="info" showIcon message="Your staff role doesn't include any dashboard sections. Use the menu to open the areas you work on." />
						</Show>
					</>
				)}
			</Skeleton>
		</div>
	);
}
