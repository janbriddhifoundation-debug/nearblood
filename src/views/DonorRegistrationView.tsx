"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import {trackPixel} from "@/utils/metaPixel";
import dayjs from "dayjs";
import Image from "next/image";
import {BRAND_ASSETS} from "@/data/Brand";
import {useFormik} from "formik";
import {useSession} from "next-auth/react";
import {Alert, Button, Card, Checkbox, DatePicker, Input, Select, Spin, Steps, message} from "antd";
import {ArrowLeftOutlined, ArrowRightOutlined, LinkOutlined} from "@ant-design/icons";
import Show from "@/components/Show";
import LocationAutoComplete from "@/components/LocationAutoComplete";
import DonorPhotoUpload from "@/components/Donor/DonorPhotoUpload";
import NgoPicker from "@/components/Donor/NgoPicker";
import NgoLogo from "@/components/Home/NgoLogo";
import {forgetJoinNgo, readJoinNgo} from "@/utils/joinNgo";
import {BLOOD_GROUPS} from "@/data/Others";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {zodFormikValidate} from "@/utils/zodFormikValidate";
import {BenefitPanel, DONOR_BENEFITS} from "@/components/Public/Benefits";
import {DONOR_MAX_AGE, DONOR_MIN_AGE, donorSelfRegistrationSchema} from "@/validationSchema/donorSchema";

const {TextArea} = Input;

type TFormValues = {
	name: string;
	gender: string;
	phone: string;
	dob: string;
	bloodGroup: string;
	address: string;
	photo?: string;
	locationName: string;
	latitude?: number;
	longitude?: number;
	// Only used to find NGOs in the same city; not stored
	city?: string | null;
	whatsappOptIn?: boolean;
	organisationId: string;
};

type TOnboardingState = {
	donor: {status: "PENDING" | "APPROVED" | "REJECTED"; Organisation: {name: string | null} | null} | null;
	claimable: {name: string | null; bloodGroup: string | null; organisationName: string | null} | null;
};

// NGO that invited this person through its "join as a donor" link
type TInvitedNgo = {id: string; name: string; logoUrl: string | null; areas: string[]};

const DETAIL_FIELDS: (keyof TFormValues)[] = ["name", "gender", "phone", "dob", "bloodGroup", "address", "locationName", "latitude", "longitude"];

const DonorRegistrationView = () => {
	const {data: session} = useSession();
	const [step, setStep] = useState(0);
	const [loading, setLoading] = useState(true);
	const [claiming, setClaiming] = useState(false);
	const [onboarding, setOnboarding] = useState<TOnboardingState>({donor: null, claimable: null});
	const [invitedNgo, setInvitedNgo] = useState<TInvitedNgo | null>(null);
	const [choosingOtherNgo, setChoosingOtherNgo] = useState(false);
	// False once the picker finds no NGO covering the donor's area: they can join the waiting list
	const [hasNearbyNgo, setHasNearbyNgo] = useState(true);

	const formik = useFormik<TFormValues>({
		initialValues: {
			name: "",
			gender: "",
			phone: "",
			dob: "",
			bloodGroup: "",
			address: "",
			photo: undefined,
			locationName: "",
			latitude: undefined,
			longitude: undefined,
			city: null,
			organisationId: "",
			whatsappOptIn: true,
		},
		validate: zodFormikValidate<TFormValues>(donorSelfRegistrationSchema),
		onSubmit: async (values) => {
			try {
				await axios.post("/api/v1/donor/registration", values);
				forgetJoinNgo();
				message.success(values.organisationId ? "Registration submitted to the NGO" : "You're on the waiting list");
				// Custom event so ad optimisation on CompleteRegistration stays NGO-only
				await trackPixel("DonorRegistration", {content_name: "donor"}, {custom: true});
				// Full reload so the session picks up the new donor profile
				window.location.href = "/donor/awaiting-approval";
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	const fetchOnboarding = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/donor/registration");
			setOnboarding({donor: data?.donor ?? null, claimable: data?.claimable ?? null});
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchOnboarding();
	}, [fetchOnboarding]);

	// Came from an NGO's invite link (?ngo=<id>, or remembered across sign-in): preselect that NGO
	useEffect(() => {
		const invitedId = new URLSearchParams(window.location.search).get("ngo") || readJoinNgo();
		if (!invitedId) return;
		axios
			.get(`/api/v1/public/ngos/${invitedId}`)
			.then(({data}) => setInvitedNgo(data?.ngo ?? null))
			.catch(() => forgetJoinNgo());
	}, []);

	useEffect(() => {
		if (session?.user?.name && !formik.values.name) {
			void formik.setFieldValue("name", session.user.name, false);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [session?.user?.name]);

	const handleClaim = async () => {
		try {
			setClaiming(true);
			await axios.post("/api/v1/donor/registration/claim");
			message.success("Your donor profile is linked");
			window.location.href = "/donor/dashboard";
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setClaiming(false);
		}
	};

	const handleNext = async () => {
		const errors = await formik.validateForm();
		const stepErrors = DETAIL_FIELDS.filter((field) => errors[field]);

		formik.setTouched(
			DETAIL_FIELDS.reduce((acc, field) => ({...acc, [field]: true}), {}),
			false,
		);

		if (stepErrors.length === 0) {
			// Choosing an area clears the NGO, so set the invited one again here
			if (invitedNgo && !choosingOtherNgo) void formik.setFieldValue("organisationId", invitedNgo.id);
			setStep(1);
		}
	};

	const getError = (field: keyof TFormValues) => (formik.touched[field] && formik.errors[field] ? <div className="text-red-500 text-xs py-1">{formik.errors[field]}</div> : null);

	if (loading) {
		return (
			<div className="h-screen flex items-center justify-center">
				<Spin size="large" />
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gray-50 py-10 px-4">
			<div className="max-w-6xl mx-auto">
				<div className="flex justify-center mb-6">
					<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[180px] h-auto" />
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
					<Card className="lg:col-span-2 !rounded-xl !shadow-lg">
						<h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900">Become a Blood Donor</h1>
						<p className="text-gray-600 mt-1 mb-6">
							{invitedNgo && !choosingOtherNgo
								? `You're joining ${invitedNgo.name}. Add your details and they will reach out when someone nearby needs your blood group.`
								: "Register once, choose an NGO near you, and they will reach out when someone nearby needs your blood group."}
						</p>

						{/* NGO already added this person - link instead of creating a duplicate */}
						<Show IF={!!onboarding.claimable}>
							<Alert
								type="info"
								showIcon
								className="!mb-6"
								message={`${onboarding.claimable?.organisationName ?? "An NGO"} has already registered you as a donor`}
								description={
									<div>
										<p className="mb-3">
											We found a donor record for your email ({onboarding.claimable?.name}, {onboarding.claimable?.bloodGroup}). Link it to your account to see your donations and
											certificates. If this isn&apos;t you, please contact that NGO.
										</p>
										<Button type="primary" icon={<LinkOutlined />} loading={claiming} onClick={handleClaim}>
											Link My Donor Profile
										</Button>
									</div>
								}
							/>
						</Show>

						<Show IF={!onboarding.claimable}>
							<Show IF={onboarding.donor?.status === "REJECTED"}>
								<Alert
									type="warning"
									showIcon
									className="!mb-6"
									message={`${onboarding.donor?.Organisation?.name ?? "The NGO"} did not approve your previous application`}
									description="You can apply again and choose another NGO."
								/>
							</Show>

							<Steps current={step} className="!mb-8" items={[{title: "Your Details"}, {title: invitedNgo && !choosingOtherNgo ? "Confirm your NGO" : "Choose an NGO"}]} />

							<form onSubmit={formik.handleSubmit}>
								<Show IF={step === 0}>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="block font-medium mb-1 text-gray-600">Full name</label>
											<Input name="name" placeholder="Enter full name" value={formik.values.name} onChange={formik.handleChange} onBlur={formik.handleBlur} />
											{getError("name")}
										</div>

										<div>
											<label className="block font-medium mb-1 text-gray-600">Phone</label>
											<Input
												name="phone"
												placeholder="10-digit mobile number"
												addonBefore="+91"
												maxLength={10}
												value={formik.values.phone}
												onChange={formik.handleChange}
												onBlur={formik.handleBlur}
											/>
											{getError("phone")}
										</div>

										<div>
											<label className="block font-medium mb-1 text-gray-600">Gender</label>
											<Select
												className="w-full"
												placeholder="Select gender"
												value={formik.values.gender || undefined}
												onChange={(value) => formik.setFieldValue("gender", value)}
												onBlur={() => formik.setFieldTouched("gender", true)}
												options={[
													{label: "Male", value: "male"},
													{label: "Female", value: "female"},
													{label: "Other", value: "other"},
												]}
											/>
											{getError("gender")}
										</div>

										<div>
											<label className="block font-medium mb-1 text-gray-600">Date of birth</label>
											<DatePicker
												className="w-full"
												format="DD MMM YYYY"
												placeholder={`You must be ${DONOR_MIN_AGE}–${DONOR_MAX_AGE} years old`}
												disabledDate={(date) => date.isAfter(dayjs().subtract(DONOR_MIN_AGE, "year"))}
												defaultPickerValue={dayjs().subtract(25, "year")}
												value={formik.values.dob ? dayjs(formik.values.dob) : null}
												onChange={(date) => formik.setFieldValue("dob", date ? date.format("YYYY-MM-DD") : "")}
												onBlur={() => formik.setFieldTouched("dob", true)}
											/>
											{getError("dob")}
										</div>

										<div>
											<label className="block font-medium mb-1 text-gray-600">Blood group</label>
											<Select
												className="w-full"
												placeholder="Select blood group"
												value={formik.values.bloodGroup || undefined}
												onChange={(value) => formik.setFieldValue("bloodGroup", value)}
												onBlur={() => formik.setFieldTouched("bloodGroup", true)}
												options={BLOOD_GROUPS.map((group) => ({label: group, value: group}))}
											/>
											{getError("bloodGroup")}
										</div>

										<div>
											<label className="block font-medium mb-1 text-gray-600">Your area</label>
											<LocationAutoComplete
												onSelectLocation={(selected) => {
													const location = Array.isArray(selected) ? selected[0] : selected;
													formik.setFieldValue("locationName", location?.location ?? "");
													formik.setFieldValue("latitude", location ? Number(location.lat) : undefined);
													formik.setFieldValue("longitude", location ? Number(location.lon) : undefined);
													formik.setFieldValue("city", location?.city ?? null);
													formik.setFieldValue("organisationId", "");
												}}
											/>
											{getError("locationName")}
										</div>

										<div className="md:col-span-2">
											<label className="block font-medium mb-1 text-gray-600">Address</label>
											<TextArea
												name="address"
												rows={3}
												placeholder="House, street, locality, city, PIN"
												value={formik.values.address}
												onChange={formik.handleChange}
												onBlur={formik.handleBlur}
											/>
											{getError("address")}
										</div>

										<div className="md:col-span-2">
											<label className="block font-medium mb-1 text-gray-600">Photo (optional)</label>
											<DonorPhotoUpload onUploaded={(filekey) => formik.setFieldValue("photo", filekey)} />
										</div>
									</div>

									<div className="mt-8 flex justify-end">
										<Button type="primary" size="large" icon={<ArrowRightOutlined />} iconPosition="end" onClick={handleNext}>
											{invitedNgo && !choosingOtherNgo ? "Next" : "Next: choose an NGO"}
										</Button>
									</div>
								</Show>

								<Show IF={step === 1}>
									<p className="text-gray-600 mb-4">Pick the NGO you want to donate through. They will verify your details before you become an active donor.</p>

									<Checkbox className="!mb-4" checked={formik.values.whatsappOptIn} onChange={(e) => formik.setFieldValue("whatsappOptIn", e.target.checked)}>
										Send me donation requests and updates on WhatsApp (reply STOP anytime to stop)
									</Checkbox>

									<Show IF={!!invitedNgo && !choosingOtherNgo}>
										<div className="rounded-xl border-2 border-red-500 bg-red-50 p-4 flex items-center gap-4">
											<NgoLogo name={invitedNgo?.name ?? null} logoUrl={invitedNgo?.logoUrl ?? null} size={56} />
											<div className="min-w-0 flex-1">
												<div className="text-xs font-semibold uppercase tracking-wider text-red-600">Invited you</div>
												<div className="font-semibold text-gray-900 break-words">{invitedNgo?.name}</div>
												{!!invitedNgo?.areas.length && <div className="text-sm text-gray-500 truncate">{invitedNgo.areas.join(" · ")}</div>}
											</div>
										</div>
										<Button
											type="link"
											className="!px-0 !mt-2"
											onClick={() => {
												setChoosingOtherNgo(true);
												void formik.setFieldValue("organisationId", "");
											}}
										>
											Choose a Different NGO Instead
										</Button>
									</Show>

									<Show IF={!invitedNgo || choosingOtherNgo}>
										<NgoPicker
											latitude={formik.values.latitude}
											longitude={formik.values.longitude}
											city={formik.values.city}
											area={formik.values.locationName}
											value={formik.values.organisationId}
											onChange={(id) => formik.setFieldValue("organisationId", id)}
											onNearbyChange={setHasNearbyNgo}
										/>
									</Show>
									{getError("organisationId")}

									<div className="mt-8 flex flex-col-reverse sm:flex-row justify-between gap-3">
										<Button size="large" icon={<ArrowLeftOutlined />} onClick={() => setStep(0)}>
											Back
										</Button>
										<Button type="primary" size="large" htmlType="submit" loading={formik.isSubmitting} disabled={!formik.values.organisationId && hasNearbyNgo}>
											{formik.values.organisationId ? "Submit to NGO" : "Join the Waiting List"}
										</Button>
									</div>
								</Show>
							</form>
						</Show>
					</Card>
					<div className="lg:sticky lg:top-6">
						<BenefitPanel title="What You Get as a Donor" benefits={DONOR_BENEFITS.slice(0, 6)} footer="Donation is always voluntary. You can pause or leave at any time." />
					</div>
				</div>
			</div>
		</div>
	);
};

export default DonorRegistrationView;
