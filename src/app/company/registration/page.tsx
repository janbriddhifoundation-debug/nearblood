"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import Image from "next/image";
import {Alert, App, Button, Card, Modal, Spin} from "antd";
import CompanyDetailsForm, {TOffice} from "@/components/Company/CompanyDetailsForm";
import {BRAND_ASSETS} from "@/data/Brand";
import {TCompanyDetails} from "@/validationSchema/companySchema";
import {getErrorMessage} from "@/utils/getErrorMessage";
import showValidationErrors from "@/utils/showValidationErrors";
import {trackPixel, trackPixelOnce} from "@/utils/metaPixel";

type TExisting = Partial<TCompanyDetails> & {Offices?: TOffice[]; rejectedAt?: string | null; rejectReason?: string | null};

// Company coordinator registers the company (or fixes it after an admin asked for changes)
const Page = () => {
	const {message} = App.useApp();
	const [existing, setExisting] = useState<TExisting | null>(null);
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [switchOpen, setSwitchOpen] = useState(false);
	const [switching, setSwitching] = useState<string | null>(null);

	useEffect(() => {
		void trackPixelOnce("company-form", "Lead", {content_name: "company_registration_form"});
	}, []);

	useEffect(() => {
		axios
			.get("/api/v1/company/registration")
			.then(({data}) => setExisting(data.company))
			.catch(() => setExisting(null))
			.finally(() => setLoading(false));
	}, []);

	const submit = async (values: TCompanyDetails & {termsAccepted?: boolean}) => {
		try {
			setSubmitting(true);
			await axios.post("/api/v1/company/registration", values);
			await trackPixel("CompleteRegistration", {content_name: "company", status: "submitted"});
			// Full reload so the session picks up the new company
			window.location.href = "/company/awaiting-approval";
		} catch (error) {
			showValidationErrors(error);
			setSubmitting(false);
		}
	};

	const switchRole = async (role: "user" | "donor") => {
		try {
			setSwitching(role);
			await axios.post("/api/v1/ngo/switch-role", {role});
			window.location.href = role === "donor" ? "/donor/registration" : "/user/dashboard";
		} catch (error) {
			message.error(getErrorMessage(error));
			setSwitching(null);
		}
	};

	if (loading) return <Spin className="!block !mx-auto !mt-24" />;

	const isResubmit = !!existing?.rejectedAt;

	return (
		<div className="min-h-screen bg-gray-50 py-8 px-4">
			<div className="max-w-4xl mx-auto">
				<div className="flex justify-center mb-6">
					<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[160px] h-auto" />
				</div>
				<h1 className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-2">{isResubmit ? "Update Your Company Registration" : "Register Your Company"}</h1>
				<p className="text-gray-600 text-center max-w-2xl mx-auto mb-6">Free for companies. Employees join with your invite link, register as blood donors with a NearBlood NGO near them, and you see how many joined and donated.</p>

				{isResubmit && <Alert type="warning" showIcon className="!mb-4" message="Our team asked for changes" description={existing?.rejectReason} />}

				<Card className="!rounded-xl !shadow-lg">
					<CompanyDetailsForm mode="register" submitting={submitting} onSubmit={submit} initialValues={existing ?? undefined} initialOffices={existing?.Offices ?? []} />
				</Card>

				{!existing && (
					<p className="text-sm text-gray-600 text-center mt-6">
						Here as an employee or to donate yourself?{" "}
						<Button type="link" className="!p-0 !h-auto" onClick={() => setSwitchOpen(true)}>
							Sign Up as a Donor or Requester Instead
						</Button>
					</p>
				)}
			</div>

			<Modal open={switchOpen} onCancel={() => setSwitchOpen(false)} footer={null} title="Use NearBlood for Yourself">
				<p className="text-gray-600">Joining your company&apos;s programme? Use the invite link from your HR team after signing up as a donor.</p>
				<div className="flex flex-col gap-2">
					<Button type="primary" loading={switching === "donor"} onClick={() => switchRole("donor")}>
						I Want to Donate Blood
					</Button>
					<Button loading={switching === "user"} onClick={() => switchRole("user")}>
						I Need Blood
					</Button>
				</div>
			</Modal>
		</div>
	);
};

export default Page;
