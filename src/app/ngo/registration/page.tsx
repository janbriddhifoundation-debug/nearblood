"use client";

import React, {useEffect, useState} from "react";
import {Input, Button, DatePicker, Upload, Select, Divider, UploadProps, message, Card, Row, Col, Form, Typography, Space, Alert, Checkbox, Modal} from "antd";
import NgoTermsContent from "@/components/Ngo/NgoTermsContent";
import {BenefitPanel, NGO_BENEFITS} from "@/components/Public/Benefits";
import {UPLOAD_RULES, uploadHint} from "@/data/Uploads";
import {checkUploadFile} from "@/utils/checkUploadFile";
import {UploadOutlined} from "@ant-design/icons";
import {useFormik} from "formik";
import dayjs from "dayjs";
import {ngoRegSchema} from "@/validationSchema/NgoSchema";
import axios from "axios";
import {NGO_TYPES} from "@/data/Ngo";
import LocationAutoComplete from "@/components/LocationAutoComplete";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {useRouter} from "next/navigation";
import {trackPixel, trackPixelOnce} from "@/utils/metaPixel";
import {NGO_PIXEL_EVENTS} from "@/data/PixelEvents";

const {Option} = Select;

const Page: React.FC = () => {
	const router = useRouter();
	const [termsOpen, setTermsOpen] = useState(false);
	const [terms, setTerms] = useState<{platformFeePercent: number; currentVersion: string} | null>(null);
	const [switchOpen, setSwitchOpen] = useState(false);
	const [switching, setSwitching] = useState<"user" | "donor" | null>(null);

	// "I'm not an NGO": move this account to a personal role, then reload so the session picks up the new role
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

	// Signed in and reached the NGO form: counts as a lead for the ads (once per session)
	useEffect(() => {
		void trackPixelOnce("ngo-form", "Lead", {content_name: "ngo_registration_form"});
		void trackPixelOnce("ngo-form-view", NGO_PIXEL_EVENTS.formView, {}, {custom: true});
	}, []);

	useEffect(() => {
		axios
			.get("/api/v1/ngo/terms")
			.then(({data}) => setTerms(data))
			.catch(() => setTerms(null));
	}, []);

	const formik = useFormik({
		initialValues: {
			name: "",
			type: "",
			regNo: "",
			estDate: null,
			address: "",
			website: "",
			regCertFilename: "",
			regionCovered: [],
			contactName: "",
			designation: "",
			email: "",
			phone: "",
			govtIdFilename: "",
			termsAccepted: false,
			whatsappOptIn: false,
		},
		validationSchema: ngoRegSchema,
		onSubmit: async (values) => {
			try {
				await axios.post(`/api/v1/ngo/registration`, {...values});
				message.success("Registration successful!");
				void trackPixel("CompleteRegistration", {content_name: "ngo", status: "submitted"});
				void trackPixel(NGO_PIXEL_EVENTS.done, {}, {custom: true});
				formik.resetForm();
				router.push("/ngo/awaiting-approval");
			} catch (error) {
				message.error(getErrorMessage(error));
			}
		},
	});

	const regCertificateUploadProps: UploadProps = {
		name: "file",
		multiple: false,
		showUploadList: true,
		maxCount: 1,
		accept: UPLOAD_RULES.document.accept,
		beforeUpload: checkUploadFile("document"),
		action: "/api/v1/upload-file",
		data: {
			type: "TEMP_NGO_REG_CERTIFICATE",
		},
		onChange(info) {
			const {status, response} = info.file;
			if (status === "done") {
				message.success(`${info.file.name} file uploaded successfully.`);
				if (response?.filekey) {
					formik.setFieldValue("regCertFilename", response.filekey);
				}
			} else if (status === "error") {
				message.error(info.file.response?.error ?? `${info.file.name} could not be uploaded. Please try again.`);
			}
		},
		onRemove(file) {
			const filekey = file.response?.filekey;
			axios
				.delete(`/api/v1/delete-upload`, {
					data: {
						filekey,
						type: "TEMP_NGO_REG_CERTIFICATE",
					},
				})
				.then(() => {
					message.success(`${file.name} file removed successfully.`);
					formik.setFieldValue("regCertFilename", "");
				})
				.catch((error) => {
					console.error("Error removing file:", error);
					message.error(`${file.name} file removal failed.`);
				});
		},
	};

	const govtIdUploadProps: UploadProps = {
		name: "file",
		multiple: false,
		showUploadList: true,
		maxCount: 1,
		accept: UPLOAD_RULES.document.accept,
		beforeUpload: checkUploadFile("document"),
		action: "/api/v1/upload-file",
		data: {
			type: "TEMP_NGO_CONTACT_ID_PROOF",
		},
		onChange(info) {
			const {status, response} = info.file;
			if (status === "done") {
				message.success(`${info.file.name} file uploaded successfully.`);
				if (response?.filekey) {
					formik.setFieldValue("govtIdFilename", response.filekey);
				}
			} else if (status === "error") {
				message.error(info.file.response?.error ?? `${info.file.name} could not be uploaded. Please try again.`);
			}
		},
		onRemove(file) {
			const filekey = file.response?.filekey;
			axios
				.delete(`/api/v1/delete-upload`, {
					data: {
						filekey,
						type: "TEMP_NGO_CONTACT_ID_PROOF",
					},
				})
				.then(() => {
					message.success(`${file.name} file removed successfully.`);
					formik.setFieldValue("govtIdFilename", "");
				})
				.catch((error) => {
					console.error("Error removing file:", error);
					message.error(`${file.name} file removal failed.`);
				});
		},
	};

	const getError = (field: keyof typeof formik.values) => formik.touched[field] && formik.errors[field];

	return (
		<div className="p-6 flex items-start justify-center">
			<div className="max-w-6xl w-full">
				<div className="mb-6">
					<Typography.Title level={2} className="!mb-0">
						Register Your NGO
					</Typography.Title>

					<Space direction="vertical" size={12} className="w-full">
						<Typography.Paragraph className="text-sm text-gray-600 !mb-0">
							Takes about 5 minutes. Keep your registration certificate and the contact person&apos;s ID ready.
						</Typography.Paragraph>

						<Alert
							type="info"
							showIcon
							message={
								<div>
									<div>Documents will remain private and used only for verification.</div>
									<div>Share accurate organisation details and a valid registration certificate. We will review your submission and get back to you.</div>
								</div>
							}
						/>

						<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
							<span>Not registering an organisation?</span>
							<Button type="link" className="!p-0 !h-auto" onClick={() => setSwitchOpen(true)}>
								Sign Up as a Donor or Requester Instead
							</Button>
						</div>
					</Space>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
					<Card className="lg:col-span-2 shadow-lg">
						<Form layout="vertical" className="space-y-6" onFinish={formik.handleSubmit}>
							<div className="text-lg font-medium">Organisation Information</div>
							<Divider />

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item label="Organisation Name" help={getError("name") ? (formik.errors.name as string) : undefined} validateStatus={getError("name") ? "error" : undefined}>
										<Input name="name" type="text" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.name} />
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item label="Organisation Type" help={getError("type") ? (formik.errors.type as string) : undefined} validateStatus={getError("type") ? "error" : undefined}>
										<Select
											className="w-full"
											placeholder="Select type"
											onChange={(val) => formik.setFieldValue("type", val)}
											onBlur={() => formik.setFieldTouched("type", true)}
											value={formik.values.type}>
											{NGO_TYPES.map((item) => (
												<Option key={item} value={item}>
													{item}
												</Option>
											))}
										</Select>
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Registration Number"
										help={getError("regNo") ? (formik.errors.regNo as string) : undefined}
										validateStatus={getError("regNo") ? "error" : undefined}>
										<Input name="regNo" type="text" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.regNo} />
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Date Started"
										help={getError("estDate") ? (formik.errors.estDate as string) : undefined}
										validateStatus={getError("estDate") ? "error" : undefined}>
										<DatePicker
											className="w-full"
											value={formik.values.estDate ? dayjs(formik.values.estDate) : null}
											onChange={(val) => formik.setFieldValue("estDate", val?.toDate() || null)}
											onBlur={() => formik.setFieldTouched("estDate", true)}
										/>
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Office Address"
										help={getError("address") ? (formik.errors.address as string) : undefined}
										validateStatus={getError("address") ? "error" : undefined}>
										<Input name="address" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.address} />
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item label="Website" help={getError("website") ? (formik.errors.website as string) : undefined} validateStatus={getError("website") ? "error" : undefined}>
										<Input name="website" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.website} />
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Registration Certificate"
										extra={`Registration certificate of your NGO, trust, society or club. ${uploadHint("document")}. Not handy? Submit now and upload it later; we need it before approval.`}
										help={getError("regCertFilename") ? (formik.errors.regCertFilename as string) : undefined}
										validateStatus={getError("regCertFilename") ? "error" : undefined}>
										<Upload {...regCertificateUploadProps} className="!w-full">
											<Button className="w-full" icon={<UploadOutlined />}>
												Choose File
											</Button>
										</Upload>
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Locations You Serve"
										help={getError("regionCovered") ? (formik.errors.regionCovered as string) : undefined}
										validateStatus={getError("regionCovered") ? "error" : undefined}>
										<LocationAutoComplete
											multiple={true}
											placeholder="Search towns or districts (add all you serve)"
											onSelectLocation={(locationData) => {
												formik.setFieldValue("regionCovered", locationData);
											}}
										/>
									</Form.Item>
								</Col>
							</Row>

							<div className="text-lg font-medium mt-4">Contact Information</div>
							<Divider />

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Contact Person"
										help={getError("contactName") ? (formik.errors.contactName as string) : undefined}
										validateStatus={getError("contactName") ? "error" : undefined}>
										<Input name="contactName" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.contactName} />
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Their Role (e.g. Secretary)"
										help={getError("designation") ? (formik.errors.designation as string) : undefined}
										validateStatus={getError("designation") ? "error" : undefined}>
										<Input name="designation" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.designation} />
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item label="Email" help={getError("email") ? (formik.errors.email as string) : undefined} validateStatus={getError("email") ? "error" : undefined}>
										<Input name="email" type="email" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.email} />
									</Form.Item>
								</Col>

								<Col xs={24} md={12} lg={12}>
									<Form.Item label="Phone" help={getError("phone") ? (formik.errors.phone as string) : undefined} validateStatus={getError("phone") ? "error" : undefined}>
										<Input name="phone" onChange={formik.handleChange} onBlur={formik.handleBlur} value={formik.values.phone} />
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={[16, 12]}>
								<Col xs={24} md={12} lg={12}>
									<Form.Item
										label="Contact Person's Government ID"
										extra={`Aadhaar, PAN, Voter ID, Passport or Driving Licence. ${uploadHint("document")}. You can also upload it after submitting.`}
										help={getError("govtIdFilename") ? (formik.errors.govtIdFilename as string) : undefined}
										validateStatus={getError("govtIdFilename") ? "error" : undefined}>
										<Upload {...govtIdUploadProps}>
											<Button icon={<UploadOutlined />}>Choose File</Button>
										</Upload>
									</Form.Item>
								</Col>
							</Row>

							<div className="mt-4 space-y-2">
								<Checkbox checked={formik.values.whatsappOptIn} onChange={(e) => formik.setFieldValue("whatsappOptIn", e.target.checked)}>
									Send updates about requests, donors and donations to the contact&apos;s WhatsApp
								</Checkbox>
								<div>
									<Checkbox checked={formik.values.termsAccepted} onChange={(e) => formik.setFieldValue("termsAccepted", e.target.checked)}>
										I have read and agree to the{" "}
										<a
											className="!text-red-600"
											onClick={(e) => {
												e.preventDefault();
												setTermsOpen(true);
											}}>
											NGO partner terms
										</a>{" "}
										on behalf of my organisation
									</Checkbox>
									{formik.submitCount > 0 && formik.errors.termsAccepted && <div className="text-red-500 text-xs py-1">{formik.errors.termsAccepted as string}</div>}
								</div>
							</div>

							<div className="mt-4 flex justify-end gap-3">
								<Button
									onClick={() => {
										formik.resetForm();
										router.push("/");
									}}>
									Cancel
								</Button>
								<Button type="primary" htmlType="submit" loading={formik.isSubmitting}>
									Register
								</Button>
							</div>
						</Form>
					</Card>
					<div className="lg:sticky lg:top-6">
						<BenefitPanel title="Why NGOs Use NearBlood" benefits={NGO_BENEFITS.slice(0, 6)} footer="Free to register. Your documents are only used to verify your NGO." />
					</div>
				</div>

				<div className="mt-6">
					<Typography.Text strong>Need help?</Typography.Text>
					<div className="text-sm text-gray-600">Raise a ticket from Help &amp; Support after registering, or write to the NearBlood team.</div>
				</div>

				<Modal
					title="NGO Partner Terms"
					open={termsOpen}
					onCancel={() => setTermsOpen(false)}
					width={720}
					footer={
						<Button
							type="primary"
							onClick={() => {
								formik.setFieldValue("termsAccepted", true);
								setTermsOpen(false);
							}}>
							I Agree
						</Button>
					}>
					{terms && <NgoTermsContent platformFeePercent={terms.platformFeePercent} version={terms.currentVersion} />}
				</Modal>
			</div>

			<Modal open={switchOpen} title="Not an NGO?" footer={null} onCancel={() => !switching && setSwitchOpen(false)}>
				<p className="text-gray-600 mb-4">
					This form is only for blood banks, NGOs and other organisations. If you signed up for yourself, switch your account below. You can still request blood as a donor.
				</p>
				<div className="grid gap-3">
					<Button type="primary" size="large" block loading={switching === "donor"} disabled={!!switching} onClick={() => switchRole("donor")}>
						I Want to Donate Blood
					</Button>
					<Button size="large" block loading={switching === "user"} disabled={!!switching} onClick={() => switchRole("user")}>
						I Need Blood for Someone
					</Button>
				</div>
			</Modal>
		</div>
	);
};

export default Page;
