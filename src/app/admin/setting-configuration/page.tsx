"use client";

import React, {useEffect, useState} from "react";
import axios from "axios";
import {useFormik} from "formik";
import {Alert, Button, Card, Input, InputNumber, Select, Spin, Switch, Tabs, message} from "antd";
import PaymentGatewaySettings from "@/components/Admin/Integrations/PaymentGatewaySettings";
import EmailSettings from "@/components/Admin/Integrations/EmailSettings";
import WhatsappSettings from "@/components/Admin/Integrations/WhatsappSettings";
import ReviewerAccessSettings from "@/components/Admin/Integrations/ReviewerAccessSettings";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {zodFormikValidate} from "@/utils/zodFormikValidate";
import {platformSettingsRefined, TPlatformSettings} from "@/validationSchema/settingsSchema";
import PageHeader from "@/components/PageHeader";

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

const GeneralSettings = () => {
	const [loading, setLoading] = useState(true);
	const [organisations, setOrganisations] = useState<{id: string; name: string | null}[]>([]);

	const formik = useFormik<TPlatformSettings>({
		initialValues: {} as TPlatformSettings,
		validate: zodFormikValidate<TPlatformSettings>(platformSettingsRefined),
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
			.then(({data}) => {
				formik.resetForm({values: data.settings});
				setOrganisations(data.organisations ?? []);
			})
			.catch((error) => message.error(getErrorMessage(error)))
			.finally(() => setLoading(false));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const {values, errors, setFieldValue, handleChange} = formik;

	return (
		<div>
			<Spin spinning={loading}>
				<form onSubmit={formik.handleSubmit} className="space-y-6">
					<Card className="!rounded-xl" title="Blood Requests">
						<div className="flex items-start gap-4">
							<Switch checked={!!values.requestsEnabled} onChange={(checked) => setFieldValue("requestsEnabled", checked)} aria-label="Open Blood Requests to the Public" />
							<div>
								<div className="font-medium">Open blood requests to the public</div>
								<div className="text-sm text-gray-500">Turns on the &quot;Request Blood&quot; button on the home page. Keep this off until enough NGOs cover each area.</div>
							</div>
						</div>
						{values.requestsEnabled && <Alert className="!mt-4" type="warning" showIcon message="Anyone who signs in will be able to raise blood requests." />}
					</Card>

					<Card className="!rounded-xl" title="Request Alerts for Your Team">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Email Alerts To" hint="For every new, closed or expired request. Separate addresses with commas. Leave empty to email all staff who handle requests." error={errors.requestAlertEmails}>
								<Input name="requestAlertEmails" value={values.requestAlertEmails} onChange={handleChange} placeholder="team@example.com" allowClear />
							</Field>
							<Field label="Mark as Not Opened After" hint="A request goes on the attention list when no NGO has opened it by then." error={errors.ngoResponseMinutes}>
								<InputNumber className="!w-full" min={5} max={1440} value={values.ngoResponseMinutes} onChange={(value) => setFieldValue("ngoResponseMinutes", value ?? 30)} addonAfter="minutes" />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Phone Sign-In (WhatsApp)">
						<div className="flex items-start gap-4">
							<Switch checked={!!values.phoneLoginEnabled} onChange={(checked) => setFieldValue("phoneLoginEnabled", checked)} aria-label="Allow Sign-In with a WhatsApp Code" />
							<div>
								<div className="font-medium">Let people sign in with a code sent on WhatsApp</div>
								<div className="text-sm text-gray-500">Adds &quot;Continue with WhatsApp&quot; next to Google. Turn on only after WhatsApp is switched on and the sign-in code template is approved and chosen under Settings → WhatsApp.</div>
							</div>
						</div>
						{values.phoneLoginEnabled && <Alert className="!mt-4" type="warning" showIcon message="If the WhatsApp sign-in template isn't working, people will see an error and can still use Google." />}
					</Card>

					<Card className="!rounded-xl" title="Ad Tracking (Meta Pixel)">
						<Field label="Meta Pixel ID" hint="From Meta Events Manager → Datasets & pixels. Counts visits from ads and NGO/donor registrations so Meta can find more people who register. Leave empty to turn it off. Never loaded in dashboards." error={errors.metaPixelId}>
							<Input className="!max-w-sm" name="metaPixelId" value={values.metaPixelId} onChange={handleChange} placeholder="e.g. 123456789012345" inputMode="numeric" allowClear />
						</Field>
					</Card>

					<Card className="!rounded-xl" title="Matching Distances">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Donor Sign-Up: NGOs Within (km)" hint="Also used to show donors nearby camps. NGOs whose location names match the donor's city are added too." error={errors.nearbyNgoRadiusKm}>
								<InputNumber className="!w-full" min={1} max={200} value={values.nearbyNgoRadiusKm} onChange={(value) => setFieldValue("nearbyNgoRadiusKm", value ?? 1)} addonAfter="km" />
							</Field>
							<Field label="NGOs See Requests Within (km)" hint="Measured from each location an NGO serves." error={errors.requestRadiusKm}>
								<InputNumber className="!w-full" min={1} max={200} value={values.requestRadiusKm} onChange={(value) => setFieldValue("requestRadiusKm", value ?? 1)} addonAfter="km" />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Donor Eligibility">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Gap Between Donations - Men" hint="NBTC guideline: 90 days" error={errors.donationGapDaysMale}>
								<InputNumber className="!w-full" min={56} max={365} value={values.donationGapDaysMale} onChange={(value) => setFieldValue("donationGapDaysMale", value ?? 90)} addonAfter="days" />
							</Field>
							<Field label="Gap Between Donations - Women" hint="NBTC guideline: 120 days" error={errors.donationGapDaysFemale}>
								<InputNumber className="!w-full" min={56} max={365} value={values.donationGapDaysFemale} onChange={(value) => setFieldValue("donationGapDaysFemale", value ?? 120)} addonAfter="days" />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Donations to NGOs">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Platform Fee" hint="NearBlood keeps this share of each donation; the NGO gets the rest. Agreed in the NGO terms - payers don't see it." error={errors.platformFeePercent}>
								<InputNumber className="!w-full" min={0} max={30} step={0.5} value={values.platformFeePercent} onChange={(value) => setFieldValue("platformFeePercent", value ?? 0)} addonAfter="%" />
							</Field>
							<Field label="NGO Terms Version" hint="Change this when the NGO terms change; every NGO is asked to accept again." error={errors.ngoTermsVersion}>
								<Input name="ngoTermsVersion" value={values.ngoTermsVersion} onChange={handleChange} />
							</Field>
							<Field label="Minimum Donation" error={errors.minDonationRupees}>
								<InputNumber className="!w-full" min={1} value={values.minDonationRupees} onChange={(value) => setFieldValue("minDonationRupees", value ?? 1)} addonBefore="₹" />
							</Field>
							<Field label="Maximum Donation" error={errors.maxDonationRupees}>
								<InputNumber className="!w-full" min={1} value={values.maxDonationRupees} onChange={(value) => setFieldValue("maxDonationRupees", value ?? 1)} addonBefore="₹" />
							</Field>
							<div className="md:col-span-2">
								<Field
									label="NearBlood Donations Go To"
									hint="When an NGO on a request can't receive money yet (bank account not verified), the requester can donate to NearBlood instead. Those donations stay in full with this organisation: no NGO share, no payout."
									error={errors.platformOrganisationId}
								>
									<Select
										className="!w-full"
										value={values.platformOrganisationId ?? ""}
										onChange={(value) => setFieldValue("platformOrganisationId", value)}
										options={[{value: "", label: "Off - only NGOs with a verified bank account"}, ...organisations.map((organisation) => ({value: organisation.id, label: organisation.name ?? organisation.id}))]}
									/>
								</Field>
							</div>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Certificates">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
							<Field label="Signatory Name" error={errors.certificateSignatoryName}>
								<Input name="certificateSignatoryName" value={values.certificateSignatoryName} onChange={handleChange} />
							</Field>
							<Field label="Signatory Title" error={errors.certificateSignatoryTitle}>
								<Input name="certificateSignatoryTitle" value={values.certificateSignatoryTitle} onChange={handleChange} />
							</Field>
							<Field label="Organisation Line" error={errors.certificateOrganisationLine}>
								<Input name="certificateOrganisationLine" value={values.certificateOrganisationLine} onChange={handleChange} />
							</Field>
						</div>
					</Card>

					<Card className="!rounded-xl" title="Public Contact">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Field label="Support Email" hint="Shown on public pages" error={errors.supportEmail}>
								<Input name="supportEmail" value={values.supportEmail} onChange={handleChange} placeholder="support@example.org" />
							</Field>
							<Field label="Support phone / helpline" error={errors.supportPhone}>
								<Input name="supportPhone" value={values.supportPhone} onChange={handleChange} maxLength={20} />
							</Field>
						</div>
					</Card>

					<div className="flex justify-end gap-3 sticky bottom-0 bg-white py-4">
						<Button onClick={() => formik.resetForm()} disabled={!formik.dirty}>
							Discard Changes
						</Button>
						<Button type="primary" htmlType="submit" loading={formik.isSubmitting} disabled={!formik.dirty}>
							Save Settings
						</Button>
					</div>
				</form>
			</Spin>
		</div>
	);
};

const Page = () => {
	return (
		<div className="dashboard-page max-w-[1200px]">
			<PageHeader title="Settings" description={<>Platform-wide switches, payment gateways, email and WhatsApp. Every change is recorded in Logs.</>} />

			<Tabs
				items={[
					{key: "general", label: "General", children: <GeneralSettings />},
					{key: "payments", label: "Payment Gateways", children: <PaymentGatewaySettings />},
					{key: "email", label: "Email", children: <EmailSettings />},
					{key: "whatsapp", label: "WhatsApp", children: <WhatsappSettings />},
					{key: "reviewer", label: "Reviewer Access", children: <ReviewerAccessSettings />},
				]}
			/>
		</div>
	);
};

export default Page;
