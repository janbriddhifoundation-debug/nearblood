"use client";

import React, {useState} from "react";
import {Button, Checkbox, Col, Form, Input, Row, Select, Switch, Tag} from "antd";
import {EnvironmentOutlined} from "@ant-design/icons";
import LocationAutoComplete from "@/components/LocationAutoComplete";
import {COMPANY_EMPLOYEE_COUNTS, COMPANY_INDUSTRIES, COMPANY_TYPES} from "@/data/Company";
import {companyProfileSchema, companyRegistrationSchema, TCompanyDetails} from "@/validationSchema/companySchema";

export type TOffice = TCompanyDetails["offices"][number];
export type TCompanyFormValues = Omit<TCompanyDetails, "offices"> & {termsAccepted?: boolean};

type Props = {
	initialValues?: Partial<TCompanyFormValues>;
	initialOffices?: TOffice[];
	mode: "register" | "profile";
	submitting: boolean;
	onSubmit: (values: TCompanyDetails & {termsAccepted?: boolean}) => void;
};

const toOptions = (values: string[]) => values.map((value) => ({value, label: value}));

// Company details: registration (with terms) and the profile page. Validates with the same zod schema as the API.
const CompanyDetailsForm = ({initialValues, initialOffices = [], mode, submitting, onSubmit}: Props) => {
	const [form] = Form.useForm<TCompanyFormValues>();
	const [offices, setOffices] = useState<TOffice[]>(initialOffices);
	const [officeError, setOfficeError] = useState<string>();
	const [pickerKey, setPickerKey] = useState(0);

	const addOffice = (location: {location: string; lat: string; lon: string} | null) => {
		if (!location?.location) return;
		setOffices((prev) => (prev.some((office) => office.locationName === location.location) ? prev : [...prev, {locationName: location.location, latitude: Number(location.lat) || null, longitude: Number(location.lon) || null}]));
		setOfficeError(undefined);
		setPickerKey((key) => key + 1);
	};

	const handleFinish = (values: TCompanyFormValues) => {
		// Empty optional fields come back from the API as null; the schema wants "" for those
		const cleaned = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === null ? "" : value]));
		const payload = {...cleaned, emailDomains: values.emailDomains ?? [], requireWorkEmail: !!values.requireWorkEmail, csrInterest: !!values.csrInterest, offices, ...(mode === "register" ? {termsAccepted: !!values.termsAccepted} : {})};
		const result = (mode === "register" ? companyRegistrationSchema : companyProfileSchema).safeParse(payload);
		if (!result.success) {
			const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[] | undefined>;
			setOfficeError(fieldErrors.offices?.[0]);
			form.setFields(
				Object.entries(fieldErrors)
					.filter(([name]) => name !== "offices")
					.map(([name, errors]) => ({name: name as keyof TCompanyFormValues, errors: errors ?? []})),
			);
			// Domain entries fail inside the array: show the first one on the field
			const domainIssue = result.error.issues.find((issue) => issue.path[0] === "emailDomains");
			if (domainIssue) form.setFields([{name: "emailDomains", errors: [domainIssue.message]}]);
			return;
		}
		onSubmit(result.data as TCompanyDetails & {termsAccepted?: boolean});
	};

	return (
		<Form form={form} layout="vertical" initialValues={{emailDomains: [], requireWorkEmail: false, csrInterest: false, ...initialValues}} onFinish={handleFinish} requiredMark="optional">
			<div className="text-lg font-semibold mb-3">Company</div>
			<Row gutter={16}>
				<Col xs={24} md={12}>
					<Form.Item label="Company Name" name="name" required>
						<Input maxLength={120} />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Company Type" name="type" required>
						<Select options={toOptions(COMPANY_TYPES)} placeholder="Choose" />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Industry" name="industry">
						<Select options={toOptions(COMPANY_INDUSTRIES)} placeholder="Choose" allowClear />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Number of Employees" name="employeeCount">
						<Select options={toOptions(COMPANY_EMPLOYEE_COUNTS)} placeholder="Choose" allowClear />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Website" name="website">
						<Input placeholder="https://" maxLength={200} />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="CIN / Registration Number" name="registrationNo" extra="Helps us verify your company faster">
						<Input maxLength={30} />
					</Form.Item>
				</Col>
				<Col xs={24}>
					<Form.Item label="Registered Address" name="address">
						<Input.TextArea rows={2} maxLength={300} />
					</Form.Item>
				</Col>
			</Row>

			<div className="text-lg font-semibold mb-1 mt-2">Office Locations</div>
			<p className="text-sm text-gray-500 mb-3">Employees pick their office when they join. Add each city or campus.</p>
			<div className="flex flex-wrap gap-2 mb-3">
				{offices.map((office) => (
					<Tag key={office.locationName} closable icon={<EnvironmentOutlined />} onClose={() => setOffices((prev) => prev.filter((item) => item.locationName !== office.locationName))} className="!py-1 !px-2 !text-sm">
						{office.locationName}
					</Tag>
				))}
			</div>
			<div className="max-w-md">
				<LocationAutoComplete key={pickerKey} placeholder="Search an office location to add" onSelectLocation={(location) => addOffice(Array.isArray(location) ? (location[0] ?? null) : location)} />
			</div>
			{officeError && <div className="text-sm text-red-500 mt-1">{officeError}</div>}

			<div className="text-lg font-semibold mb-3 mt-6">Programme Coordinator</div>
			<Row gutter={16}>
				<Col xs={24} md={12}>
					<Form.Item label="Name" name="contactName" required>
						<Input maxLength={80} />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Designation" name="designation">
						<Input placeholder="HR / CSR / Admin" maxLength={80} />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Work Email" name="contactEmail" required>
						<Input type="email" />
					</Form.Item>
				</Col>
				<Col xs={24} md={12}>
					<Form.Item label="Mobile Number" name="contactPhone" required>
						<Input addonBefore="+91" maxLength={10} inputMode="numeric" />
					</Form.Item>
				</Col>
			</Row>

			<div className="text-lg font-semibold mb-3 mt-2">Who Can Join</div>
			<Form.Item label="Work Email Domains" name="emailDomains" extra="For example yourcompany.com. Press Enter after each domain.">
				<Select mode="tags" tokenSeparators={[",", " "]} placeholder="yourcompany.com" open={false} />
			</Form.Item>
			<Form.Item name="requireWorkEmail" valuePropName="checked" label="Employees must confirm their work email to join" extra="We email them a code. Turn this off if many employees don't have a company email.">
				<Switch />
			</Form.Item>

			<Form.Item name="csrInterest" valuePropName="checked">
				<Checkbox>We&apos;re interested in a CSR partnership or donating to the NearBlood initiative</Checkbox>
			</Form.Item>

			{mode === "register" && (
				<Form.Item name="termsAccepted" valuePropName="checked">
					<Checkbox>
						I confirm I&apos;m authorised to register this company and accept the{" "}
						<a href="/terms" target="_blank" rel="noreferrer">
							Terms
						</a>{" "}
						and{" "}
						<a href="/privacy" target="_blank" rel="noreferrer">
							Privacy Policy
						</a>
						.
					</Checkbox>
				</Form.Item>
			)}

			<Button type="primary" htmlType="submit" loading={submitting} className="!h-[44px] !font-semibold !px-6">
				{mode === "register" ? "Submit for Approval" : "Save Changes"}
			</Button>
		</Form>
	);
};

export default CompanyDetailsForm;
