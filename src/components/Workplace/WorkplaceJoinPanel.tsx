"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import Link from "next/link";
import {useSession} from "next-auth/react";
import {Alert, App, Button, Checkbox, Form, Input, Select, Spin} from "antd";
import {CheckCircleFilled, GoogleOutlined, MailOutlined} from "@ant-design/icons";
import {useSignIn} from "@/hooks/useSignIn";
import {isPersonalRole} from "@/utils/roleRoutes";
import {possessive} from "@/data/Company";
import {getErrorMessage} from "@/utils/getErrorMessage";
import showValidationErrors from "@/utils/showValidationErrors";
import type {TInviteCompany} from "@/services/publicCompanyService";

type TJoinValues = {officeId?: string; department?: string; shareName: boolean; shareBloodGroup: boolean; workEmail?: string; emailCode?: string};

// Sign in, (confirm work email), choose office and privacy, join. Then on to the donor profile if there isn't one yet.
const WorkplaceJoinPanel = ({inviteCode, company}: {inviteCode: string; company: TInviteCompany}) => {
	const {message} = App.useApp();
	const {data: session, status} = useSession();
	const startSignIn = useSignIn();
	const [form] = Form.useForm<TJoinValues>();
	const shareName = Form.useWatch("shareName", form);
	const [membership, setMembership] = useState<{inviteCode: string; companyName: string} | null | undefined>(undefined);
	const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
	const [sending, setSending] = useState(false);
	const [joining, setJoining] = useState(false);

	const role = session?.user?.role;
	const personal = isPersonalRole(role);

	useEffect(() => {
		if (status !== "authenticated" || !personal) return;
		axios
			.get("/api/v1/workplace/me")
			.then(({data}) => setMembership(data.membership))
			.catch(() => setMembership(null));
	}, [status, personal]);

	if (status === "loading") return <Spin />;

	if (status !== "authenticated") {
		return (
			<div className="space-y-3">
				<Button type="primary" size="large" icon={<GoogleOutlined />} onClick={() => startSignIn(`/workplace/${inviteCode}?intent=workplace`)} className="!h-[52px] !px-8 !font-semibold">
					Sign In to Join
				</Button>
				<p className="text-sm text-gray-500 m-0">Use your personal Google account or phone, so your donor profile stays with you if you change jobs.</p>
			</div>
		);
	}

	if (!role) return <p className="text-sm text-gray-600">Setting up your account…</p>;

	if (!personal) {
		return <Alert type="info" showIcon message="You're signed in with an organisation or admin account" description="Sign out and sign in with your personal account to join as a donor." />;
	}

	if (membership === undefined) return <Spin />;

	if (membership?.inviteCode === inviteCode) {
		return (
			<Alert
				type="success"
				showIcon
				icon={<CheckCircleFilled />}
				message={`You're part of ${possessive(company.name)} programme`}
				description={
					<div className="space-y-2">
						<div>Change what your company can see on your donor profile.</div>
						<Link href={session?.user?.donorId ? "/donor/profile#workplace" : "/donor/registration"}>
							<Button type="primary">{session?.user?.donorId ? "Open My Donor Profile" : "Finish My Donor Profile"}</Button>
						</Link>
					</div>
				}
			/>
		);
	}

	const sendCode = async () => {
		try {
			const email = (await form.validateFields(["workEmail"])).workEmail ?? "";
			setSending(true);
			await axios.post(`/api/v1/workplace/${inviteCode}/work-email`, {email});
			setCodeSentTo(email);
			message.success(`Code sent to ${email}`);
		} catch (error) {
			if (axios.isAxiosError(error)) message.error(getErrorMessage(error));
		} finally {
			setSending(false);
		}
	};

	const join = async (values: TJoinValues) => {
		try {
			setJoining(true);
			const {data} = await axios.post(`/api/v1/workplace/${inviteCode}/join`, {...values, officeId: values.officeId ?? "", department: values.department ?? "", shareBloodGroup: !!values.shareBloodGroup, shareName: !!values.shareName});
			message.success(`Welcome to ${possessive(company.name)} blood donor programme`);
			window.location.href = data.hasDonorProfile ? "/donor/dashboard" : "/donor/registration";
		} catch (error) {
			showValidationErrors(error);
			setJoining(false);
		}
	};

	const domains = company.emailDomains.map((domain) => `@${domain}`).join(" or ");

	return (
		<Form form={form} layout="vertical" initialValues={{shareName: true, shareBloodGroup: false}} onFinish={join} className="max-w-lg">
			{membership && <Alert type="warning" showIcon className="!mb-4" message={`You're currently in ${possessive(membership.companyName)} programme`} description="Joining here moves you to this company. Your donor profile and NGO stay the same." />}

			{company.requireWorkEmail && (
				<>
					<Form.Item label="Work Email" name="workEmail" rules={[{required: true, type: "email", message: "Enter your work email"}]} extra={`We'll send a code to confirm you work at ${company.name}${domains ? ` (${domains})` : ""}.`}>
						<Input prefix={<MailOutlined />} placeholder={`you${company.emailDomains[0] ? `@${company.emailDomains[0]}` : "@company.com"}`} disabled={!!codeSentTo} />
					</Form.Item>
					{codeSentTo ? (
						<Form.Item label="6-digit Code" name="emailCode" rules={[{required: true, len: 6, message: "Enter the 6-digit code"}]} extra={<Button type="link" className="!p-0" onClick={() => setCodeSentTo(null)}>Use a different email</Button>}>
							<Input inputMode="numeric" maxLength={6} />
						</Form.Item>
					) : (
						<Button onClick={sendCode} loading={sending} className="!mb-6">
							Send Code
						</Button>
					)}
				</>
			)}

			{company.offices.length > 0 && (
				<Form.Item label="Your Office" name="officeId">
					<Select placeholder="Choose your office" allowClear options={company.offices.map((office) => ({value: office.id, label: office.locationName}))} />
				</Form.Item>
			)}
			<Form.Item label="Department (optional)" name="department">
				<Input maxLength={60} placeholder="e.g. Finance" />
			</Form.Item>

			<div className="rounded-xl bg-gray-50 border border-gray-100 p-4 mb-4">
				<div className="font-semibold text-ink mb-1">What {company.name} can see</div>
				<p className="text-sm text-gray-600 mt-0 mb-3">Your company always sees totals only (how many joined and donated). Your phone, email and health details are never shared.</p>
				<Form.Item name="shareName" valuePropName="checked" className="!mb-1">
					<Checkbox>Show my name and donation count to {company.name}</Checkbox>
				</Form.Item>
				<Form.Item name="shareBloodGroup" valuePropName="checked" className="!mb-0">
					<Checkbox disabled={!shareName}>Also show my blood group</Checkbox>
				</Form.Item>
			</div>

			<Button type="primary" size="large" htmlType="submit" loading={joining} disabled={company.requireWorkEmail && !codeSentTo} className="!h-[52px] !px-8 !font-semibold w-full sm:w-auto">
				Join the Programme
			</Button>
		</Form>
	);
};

export default WorkplaceJoinPanel;
