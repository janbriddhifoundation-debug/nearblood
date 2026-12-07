"use client";

import PageHeader from "@/components/PageHeader";
import React, {useEffect, useState} from "react";
import dayjs from "dayjs";
import styled from "styled-components";
import {Form, Input, Button, Select, DatePicker, TimePicker, Row, Col, Checkbox, Alert} from "antd";
import {clearRequestDraft, loadRequestDraft, type TRequestDraft} from "@/utils/requestDraft";
import ApprovalWaitingModal from "@/components/ApprovalWaitingModal";
import LocationAutoComplete from "@/components/LocationAutoComplete";
import axios from "axios";
import showValidationErrors from "@/utils/showValidationErrors";
import {useRouter} from "next/navigation";

const {Option} = Select;
const {TextArea} = Input;

const StyledForm = styled(Form)`
	.ant-form-item-explain-error {
		font-size: 13px;
	}
`;

interface LocationData {
	location: string;
	lat: string;
	lon: string;
}

const UserRequestView = () => {
	const router = useRouter();
	const [form] = Form.useForm();
	const [submitting, setSubmitting] = useState(false);
	const [isModalVisible, setIsModalVisible] = useState(false);
	const [requestId, setRequestId] = useState<string | number | null>(null);
	// Filled in from the home page quick request (kept in the browser across sign-in)
	const [draft, setDraft] = useState<TRequestDraft | null>(null);

	useEffect(() => {
		const saved = loadRequestDraft();
		if (!saved) return;
		setDraft(saved);
		form.setFieldsValue({bloodGroup: saved.bloodGroup, units: saved.units, urgency: saved.urgency, locationName: saved.locationName, latitude: saved.latitude, longitude: saved.longitude, requirementDate: dayjs(saved.requirementDate)});
	}, [form]);

	interface FormValues {
		patientName: string;
		age: string | number;
		gender: string;
		patientAddress?: string;
		relWRequester?: string;
		hospitalRegNo?: string;
		bloodGroup: string;
		units: number;
		urgency: string;
		reason: string;
		hospital: string;
		locationName: string;
		latitude?: string;
		longitude?: string;
		requirementDate?: string;
		requirementTime?: string;
		contact: string;
		notes?: string;
	}

	const onFinish = async (values: unknown) => {
		const v = values as FormValues;
		setSubmitting(true);
		try {
			const {data} = await axios.post("/api/v1/user/requests", {...v, age: Number(v.age), latitude: Number(v.latitude as unknown as string), longitude: Number(v.longitude as unknown as string)});
			setRequestId(data.request.id);
			form.resetFields();
			clearRequestDraft();
			setDraft(null);
			setIsModalVisible(true);
		} catch (error) {
			console.error("Errr----", error);
			showValidationErrors(error as unknown);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<>
			<PageHeader title="Request Blood" description="Tell us about the patient and the hospital. Verified NGOs near the hospital will find matching donors and contact you." />
			<div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 lg:p-8">
				<h2 className="text-lg font-semibold text-ink mb-5 pb-3 border-b border-gray-200">Patient & Hospital Details</h2>

				{draft && <Alert type="success" showIcon className="!mb-5" message="We've filled in the blood group, units, location and date from the home page. Add the patient's details below." />}

				<StyledForm form={form} layout="vertical" onFinish={onFinish} requiredMark={false}>
					<Row gutter={16}>
						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="patientName"
								label={
									<span>
										Patient Name<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true, message: "Please enter patient name"}]}>
								<Input placeholder="Patient Full Name" />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="age"
								label={
									<span>
										Age<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[
									{required: true, message: "Please enter age"},
									{pattern: /^[0-9]+$/, message: "Age must be a number"},
								]}>
								<Input placeholder="Age" type="number" />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="gender"
								label={
									<span>
										Gender<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true, message: "Please select gender"}]}>
								<Select placeholder="Select Gender">
									<Option value="male">Male</Option>
									<Option value="female">Female</Option>
									<Option value="other">Other</Option>
								</Select>
							</Form.Item>
						</Col>
					</Row>

					<Row gutter={16}>
						<Col xs={24} sm={12} lg={8}>
							<Form.Item name="patientAddress" label="Patient Address">
								<Input placeholder="Patient's home address" />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item name="relWRequester" label="Your Relation to the Patient">
								<Input placeholder="e.g. Father, Friend, Self" />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item name="hospitalRegNo" label="Patient's Hospital ID (if any)">
								<Input placeholder="Registration or bed number" />
							</Form.Item>
						</Col>
					</Row>

					<Row gutter={16}>
						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="bloodGroup"
								label={
									<span>
										Blood Group<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Select placeholder="Blood Group">
									<Option value="A+">A+</Option>
									<Option value="A-">A-</Option>
									<Option value="B+">B+</Option>
									<Option value="B-">B-</Option>
									<Option value="O+">O+</Option>
									<Option value="O-">O-</Option>
									<Option value="AB+">AB+</Option>
									<Option value="AB-">AB-</Option>
								</Select>
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="units"
								label={
									<span>
										Units (Bags) Needed<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Select placeholder="How many units">
									{Array.from({length: 10}, (_, i) => (
										<Option key={i + 1} value={i + 1}>
											{i + 1}
										</Option>
									))}
								</Select>
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="urgency"
								label={
									<span>
										How Urgent?<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Select placeholder="How urgent is it?">
									<Option value="high">Emergency (Needed Today)</Option>
									<Option value="medium">Soon (Within 2 Days)</Option>
									<Option value="low">Planned (Surgery or Later Date)</Option>
								</Select>
							</Form.Item>
						</Col>
					</Row>

					<Row gutter={16}>
						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="reason"
								label={
									<span>
										Why Is Blood Needed?<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Select placeholder="Choose a reason">
									<Option value="surgery">Surgery</Option>
									<Option value="accident">Accident</Option>
									<Option value="disease">Medical Condition</Option>
								</Select>
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="hospital"
								label={
									<span>
										Hospital Name<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Input placeholder="e.g. Gauhati Medical College" />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="locationName"
								label={
									<span>
										Hospital Location<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<LocationAutoComplete
									key={draft?.savedAt ?? "empty"}
									defaultLocation={draft ? {location: draft.locationName, lat: draft.latitude, lon: draft.longitude} : null}
									onSelectLocation={(locationData: LocationData | LocationData[]) => {
										const location = Array.isArray(locationData) ? locationData[0] : locationData;
										if (!location) return;
										form.setFieldsValue({
											locationName: location?.location,
											latitude: location?.lat,
											longitude: location?.lon,
										});
									}}
								/>
							</Form.Item>

							<Form.Item name="latitude" hidden>
								<Input type="hidden" />
							</Form.Item>

							<Form.Item name="longitude" hidden>
								<Input type="hidden" />
							</Form.Item>
						</Col>
					</Row>

					<Row gutter={16}>
						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="requirementDate"
								label={
									<span>
										Date Needed<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<DatePicker style={{width: "100%"}} />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="requirementTime"
								label={
									<span>
										Time Needed<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<TimePicker use12Hours format="h:mm A" style={{width: "100%"}} />
							</Form.Item>
						</Col>

						<Col xs={24} sm={12} lg={8}>
							<Form.Item
								name="contact"
								label={
									<span>
										Contact Number<span style={{color: "red", marginLeft: 4}}>*</span>
									</span>
								}
								rules={[{required: true}]}>
								<Input placeholder="10-digit mobile number" />
							</Form.Item>
						</Col>
					</Row>

					<Form.Item name="notes" label="Notes (Optional)">
						<TextArea rows={4} placeholder="Write anything we need to know" />
					</Form.Item>

					<Form.Item name="whatsappOptIn" valuePropName="checked" initialValue={true}>
						<Checkbox>Send updates about this request to the contact number on WhatsApp (reply STOP anytime to stop)</Checkbox>
					</Form.Item>

					<Form.Item className="!mb-0 text-right">
						<Button disabled={submitting} loading={submitting} type="primary" htmlType="submit" size="large" className="w-full sm:w-auto !font-semibold">
							Send My Request
						</Button>
					</Form.Item>
				</StyledForm>
			</div>
			<ApprovalWaitingModal open={isModalVisible} onCancel={() => setIsModalVisible(false)} onSeeOverview={() => router.push(`/user/request/${requestId}`)} />
		</>
	);
};

export default UserRequestView;
