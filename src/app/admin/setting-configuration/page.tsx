"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import {useFormik} from "formik";
import {Alert, Button, Card, Input, InputNumber, Spin, Switch, message} from "antd";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {zodFormikValidate} from "@/utils/zodFormikValidate";
import {platformSettingsSchema, TPlatformSettings} from "@/validationSchema/settingsSchema";

function Field({label, hint, error, children}: {label: string; hint?: string; error?: string; children: React.ReactNode}) {
	return (
		<div>
			<label className="block font-medium mb-1 text-gray-700">{label}</label>
			{children}
			{hint && <div className="text-xs text-gray-500 mt-1">{hint}</div>}
			{error && <div className="text-red-500 text-xs mt-1">{error}</div>}
		</div>
	);
}

const Page = () => {
	const [loading, setLoading] = useState(true);

	const formik = useFormik<TPlatformSettings>({
		initialValues: {} as TPlatformSettings,
		validate: zodFormikValidate<TPlatformSettings>(platformSettingsSchema),
		onSubmit: async (values, {resetForm}) => {
			try {
				const {data} = await axios.put("/api/v1/admin/settings", values);
				message.success(data?.changedKeys?.length ? "Settings saved" : "Nothing changed");
				resetForm({values: data.settings});
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	useEffect(() => {
		axios
			.get("/api/v1/admin/settings")
			.then(({data}) => formik.resetForm({values: data.settings}))
			.catch((error) => message.error(getErrorMessage(error)))
			.finally(() => setLoading(false));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const {values, errors, setFieldValue, handleChange} = formik;

	return (
		<div style={{padding: 32, maxWidth: 1100, margin: "0 auto"}}>
			<div className="text-2xl font-semibold mb-5">Settings & configuration</div>
			<div className="text-sm leading-[22px] text-gray-600 mb-8">Platform-wide switches and numbers. Every change is recorded in Logs.</div>

			<Spin spinning={loading}>
				<form onSubmit={formik.handleSubmit} className="space-y-6">
					<Card className="!rounded-xl" title="Blood requests">
						<div className="flex items-start gap-4">
							<Switch checked={!!values.requestsEnabled} onChange={(checked) => setFieldValue("requestsEnabled", checked)} aria-label="Open blood requests to the public" />
							<div>
								<div className="font-medium">Open blood requests to the public</div>
								<div className="text-sm text-gray-500">Turns on the &quot;Request Blood&quot; button on the home page. Keep this off until enough NGOs cover each area.</div>
							</div>
						</div>
						{values.requestsEnabled && <Alert className="!mt-4" type="warning" showIcon message="Anyone who signs in will be able to raise blood requests." />}
					</Card>

					<Card className="!rounded-xl" title="Matching distances">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Donor sign-up: NGOs within (km)" hint="Also used to show donors nearby camps. City and region name matches are added on top." error={errors.nearbyNgoRadiusKm}>
								<InputNumber className="!w-full" min={1} max={200} value={values.nearbyNgoRadiusKm} onChange={(value) => setFieldValue("nearbyNgoRadiusKm", value ?? 1)} addonAfter="km" />
							</Field>
							<Field label="NGOs see requests within (km)" hint="Around each region an NGO covers." error={errors.requestRadiusKm}>
								<InputNumber className="!w-full" min={1} max={200} value={values.requestRadiusKm} onChange={(value) => setFieldValue("requestRadiusKm", value ?? 1)} addonAfter="km" />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Donor eligibility">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Gap between donations - men" hint="NBTC guideline: 90 days" error={errors.donationGapDaysMale}>
								<InputNumber className="!w-full" min={56} max={365} value={values.donationGapDaysMale} onChange={(value) => setFieldValue("donationGapDaysMale", value ?? 90)} addonAfter="days" />
							</Field>
							<Field label="Gap between donations - women" hint="NBTC guideline: 120 days" error={errors.donationGapDaysFemale}>
								<InputNumber className="!w-full" min={56} max={365} value={values.donationGapDaysFemale} onChange={(value) => setFieldValue("donationGapDaysFemale", value ?? 120)} addonAfter="days" />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Certificates">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
							<Field label="Signatory name" error={errors.certificateSignatoryName}>
								<Input name="certificateSignatoryName" value={values.certificateSignatoryName} onChange={handleChange} />
							</Field>
							<Field label="Signatory title" error={errors.certificateSignatoryTitle}>
								<Input name="certificateSignatoryTitle" value={values.certificateSignatoryTitle} onChange={handleChange} />
							</Field>
							<Field label="Organisation line" error={errors.certificateOrganisationLine}>
								<Input name="certificateOrganisationLine" value={values.certificateOrganisationLine} onChange={handleChange} />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Public contact">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Support email" hint="Shown on public pages" error={errors.supportEmail}>
								<Input name="supportEmail" value={values.supportEmail} onChange={handleChange} placeholder="support@example.org" />
							</Field>
							<Field label="Support phone / helpline" error={errors.supportPhone}>
								<Input name="supportPhone" value={values.supportPhone} onChange={handleChange} maxLength={20} />
							</Field>
						</div>
					</Card>

					<div className="flex justify-end gap-3 sticky bottom-0 bg-white py-4">
						<Button onClick={() => formik.resetForm()} disabled={!formik.dirty}>
							Discard changes
						</Button>
						<Button type="primary" htmlType="submit" loading={formik.isSubmitting} disabled={!formik.dirty}>
							Save settings
						</Button>
					</div>
				</form>
			</Spin>
		</div>
	);
};

export default Page;
