"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import {App, Card, Spin} from "antd";
import PageHeader from "@/components/PageHeader";
import NgoLogoUpload from "@/components/Ngo/NgoLogoUpload";
import CompanyDetailsForm, {TCompanyFormValues, TOffice} from "@/components/Company/CompanyDetailsForm";
import {TCompanyDetails} from "@/validationSchema/companySchema";
import {getErrorMessage} from "@/utils/getErrorMessage";
import showValidationErrors from "@/utils/showValidationErrors";

type TProfile = TCompanyFormValues & {Offices: TOffice[]};

const Page = () => {
	const {message} = App.useApp();
	const [profile, setProfile] = useState<TProfile | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		axios
			.get("/api/v1/company/profile")
			.then(({data}) => setProfile(data.company))
			.catch((error) => message.error(getErrorMessage(error)));
	}, [message]);

	const save = async (values: TCompanyDetails) => {
		try {
			setSaving(true);
			await axios.put("/api/v1/company/profile", values);
			message.success("Company profile saved");
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	if (!profile) return <Spin className="!block !mx-auto !mt-16" />;

	return (
		<div className="dashboard-page">
			<PageHeader title="Company Profile" description="Details employees see when they join, and who can join." />
			<div className="space-y-6">
				<NgoLogoUpload endpoint="/api/v1/company/logo" uploadType="TEMP_COMPANY_LOGO" title="Company Logo" text="Your logo appears on the invite page and next to the NearBlood logo on certificates of employees who donate while in your programme. Use a PNG with a transparent or white background, at least 400px wide." />
				<Card className="!rounded-xl">
					<CompanyDetailsForm mode="profile" submitting={saving} onSubmit={save} initialValues={profile} initialOffices={profile.Offices} />
				</Card>
			</div>
		</div>
	);
};

export default Page;
