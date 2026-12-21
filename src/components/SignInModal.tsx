"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import {Button, Divider, Input, Modal} from "antd";
import {GoogleOutlined, WhatsAppOutlined} from "@ant-design/icons";
import {signIn} from "next-auth/react";
import Show from "@/components/Show";
import {useSignInStore} from "@/stores/useSignInStore";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {LOGIN_CODE_RESEND_SECONDS} from "@/data/PhoneLogin";
import {isInAppBrowser} from "@/utils/inAppBrowser";

const ERROR_MESSAGES: Record<string, string> = {
	wrong_code: "Wrong code. Check the WhatsApp message and try again.",
	expired: "This code has expired. Ask for a new one.",
	too_many: "Too many attempts. Please wait a few minutes.",
	invalid: "Enter the 6-digit code.",
	unavailable: "Phone sign-in isn't available right now. Please continue with Google.",
};

// Mounted once (app/providers.tsx). Opened by hooks/useSignIn when WhatsApp phone login is switched on.
const SignInModal = () => {
	const {open, callbackUrl, hide, showInApp, setPhoneLoginEnabled} = useSignInStore();
	const [step, setStep] = useState<"phone" | "code">("phone");
	const [phone, setPhone] = useState("");
	const [code, setCode] = useState("");
	const [name, setName] = useState("");
	const [isNewUser, setIsNewUser] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [resendIn, setResendIn] = useState(0);

	// Whether to offer phone login at all (public setting)
	useEffect(() => {
		axios
			.get("/api/v1/public/settings")
			.then(({data}) => setPhoneLoginEnabled(!!data?.settings?.phoneLoginEnabled))
			.catch(() => setPhoneLoginEnabled(false));
	}, [setPhoneLoginEnabled]);

	useEffect(() => {
		if (resendIn <= 0) return;
		const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
		return () => clearTimeout(timer);
	}, [resendIn]);

	const reset = () => {
		setStep("phone");
		setCode("");
		setError("");
	};

	const sendCode = async () => {
		setError("");
		if (!/^[6-9]\d{9}$/.test(phone)) {
			setError("Enter your 10-digit mobile number");
			return;
		}
		try {
			setBusy(true);
			const {data} = await axios.post("/api/auth/phone/send-code", {phone});
			setIsNewUser(!!data?.isNewUser);
			setStep("code");
			setResendIn(LOGIN_CODE_RESEND_SECONDS);
		} catch (sendError) {
			setError(getErrorMessage(sendError));
		} finally {
			setBusy(false);
		}
	};

	const verify = async () => {
		setError("");
		if (!/^\d{6}$/.test(code)) {
			setError(ERROR_MESSAGES.invalid);
			return;
		}
		try {
			setBusy(true);
			const result = await signIn("phone", {phone, code, name: isNewUser ? name : undefined, redirect: false});
			if (result?.error) {
				setError(ERROR_MESSAGES[result.code ?? ""] ?? ERROR_MESSAGES.wrong_code);
				return;
			}
			// Full reload so the header, role picker and middleware all see the new session
			window.location.href = callbackUrl || window.location.href;
		} finally {
			setBusy(false);
		}
	};

	return (
		<Modal
			open={open}
			centered
			width={420}
			footer={null}
			onCancel={() => {
				hide();
				reset();
			}}
			title={<div className="font-display text-lg">Sign In to NearBlood</div>}>
			<p className="text-sm text-gray-500 mb-4">New here? Signing in creates your free account.</p>

			<Button size="large" block icon={<GoogleOutlined />} onClick={() => (isInAppBrowser() ? showInApp() : signIn("google", callbackUrl ? {callbackUrl} : undefined))}>
				Continue with Google
			</Button>

			<Divider plain className="!text-gray-400 !text-xs">
				or use your WhatsApp number
			</Divider>

			<Show IF={step === "phone"}>
				<Input
					size="large"
					addonBefore="+91"
					inputMode="numeric"
					autoComplete="tel-national"
					maxLength={10}
					placeholder="10-digit mobile number"
					value={phone}
					onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
					onPressEnter={sendCode}
					aria-label="Mobile Number"
				/>
				<Button type="primary" size="large" block icon={<WhatsAppOutlined />} loading={busy} onClick={sendCode} className="!mt-3">
					Send Code on WhatsApp
				</Button>
			</Show>

			<Show IF={step === "code"}>
				<p className="text-sm text-gray-600 mb-3">
					We sent a 6-digit code to <strong>+91 {phone}</strong> on WhatsApp.{" "}
					<button type="button" className="text-brand cursor-pointer" onClick={reset}>
						Change Number
					</button>
				</p>
				<Input
					size="large"
					inputMode="numeric"
					autoComplete="one-time-code"
					maxLength={6}
					placeholder="6-digit code"
					value={code}
					onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
					onPressEnter={verify}
					aria-label="Sign-In Code"
					className="!tracking-[0.3em] !text-center"
				/>
				<Show IF={isNewUser}>
					<Input size="large" maxLength={80} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your Name" className="!mt-3" />
				</Show>
				<Button type="primary" size="large" block loading={busy} onClick={verify} className="!mt-3">
					Verify and Sign In
				</Button>
				<div className="text-center text-sm mt-3">
					{resendIn > 0 ? (
						<span className="text-gray-400">Resend code in {resendIn}s</span>
					) : (
						<button type="button" className="text-brand cursor-pointer" onClick={sendCode} disabled={busy}>
							Resend Code
						</button>
					)}
				</div>
			</Show>

			<Show IF={!!error}>
				<div className="text-sm text-red-500 mt-3" role="alert">
					{error}
				</div>
			</Show>
		</Modal>
	);
};

export default SignInModal;
