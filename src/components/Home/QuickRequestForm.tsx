"use client";

import React, {useState} from "react";
import axios from "axios";
import dayjs, {type Dayjs} from "dayjs";
import {Button, DatePicker, InputNumber, Segmented, message} from "antd";
import {CheckCircleFilled, EnvironmentOutlined, InfoCircleFilled} from "@ant-design/icons";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import LocationAutoComplete from "@/components/LocationAutoComplete";
import Show from "@/components/Show";
import {ANY_BLOOD_GROUP, REQUEST_BLOOD_GROUPS} from "@/data/Others";
import {useSignIn} from "@/hooks/useSignIn";
import {saveRequestDraft} from "@/utils/requestDraft";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TPlace = {location: string; lat: string; lon: string};
type TWhen = "today" | "tomorrow" | "later";
type TMatch = {ngos: number; sameGroupDonors: number; compatibleDonors: number};

// Home page "Need Blood?" box: the 4 things that decide who can help. Shows how many verified NGOs and donors
// cover the hospital, then signs in and continues on the full request form with these filled in.
const QuickRequestForm = () => {
	const {status} = useSession();
	const router = useRouter();
	const startSignIn = useSignIn();
	const [bloodGroup, setBloodGroup] = useState<string>();
	const [place, setPlace] = useState<TPlace | null>(null);
	const [units, setUnits] = useState(1);
	const [when, setWhen] = useState<TWhen>("today");
	const [laterDate, setLaterDate] = useState<Dayjs | null>(null);
	const [checking, setChecking] = useState(false);
	const [match, setMatch] = useState<TMatch | null>(null);
	const [showErrors, setShowErrors] = useState(false);

	const neededOn = when === "today" ? dayjs() : when === "tomorrow" ? dayjs().add(1, "day") : laterDate;
	const ready = !!bloodGroup && !!place && !!neededOn;

	const findDonors = async () => {
		setShowErrors(true);
		if (!ready) return;
		try {
			setChecking(true);
			const {data} = await axios.get("/api/v1/public/request-match", {params: {lat: place.lat, lon: place.lon, bloodGroup}});
			setMatch(data);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setChecking(false);
		}
	};

	const continueRequest = () => {
		if (!ready) return;
		saveRequestDraft({
			bloodGroup,
			units,
			locationName: place.location,
			latitude: place.lat,
			longitude: place.lon,
			requirementDate: neededOn.format("YYYY-MM-DD"),
			urgency: when === "today" ? "high" : when === "tomorrow" ? "medium" : "low",
		});
		if (status === "authenticated") router.push("/user/request?draft=1");
		else startSignIn("/?intent=request");
	};

	// Editing anything hides the old result
	const edit =
		<T,>(setter: (value: T) => void) =>
		(value: T) => {
			setter(value);
			setMatch(null);
		};

	const anyGroup = bloodGroup === ANY_BLOOD_GROUP;
	const exactDonors = match ? (anyGroup ? match.compatibleDonors : match.sameGroupDonors) : 0;
	const groupLabel = anyGroup ? "" : `${bloodGroup} `;
	const compatibleOthers = match ? match.compatibleDonors - exactDonors : 0;

	return (
		<div id="request" className="rounded-2xl bg-white p-5 sm:p-6 shadow-2xl scroll-mt-24">
			<div className="font-display text-xl font-semibold text-ink">Need Blood?</div>
			<p className="text-sm text-gray-500 mt-1 mb-4">Tell us what&apos;s needed. We&apos;ll show who can help near the hospital. Free for patients.</p>

			<div className="space-y-4">
				<div>
					<div className="text-sm font-medium text-gray-700 mb-2">Blood Group Needed</div>
					<div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Blood Group Needed">
						{REQUEST_BLOOD_GROUPS.map((group) => (
							<button
								key={group}
								type="button"
								role="radio"
								aria-checked={bloodGroup === group}
								onClick={() => edit(setBloodGroup)(group)}
								className={`${group === ANY_BLOOD_GROUP ? "col-span-4 " : ""}h-10 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${bloodGroup === group ? "border-brand bg-brand !text-white" : "border-gray-200 bg-white text-ink hover:border-brand hover:text-brand"}`}>
								{group}
							</button>
						))}
					</div>
					<Show IF={showErrors && !bloodGroup}>
						<div className="text-xs text-red-500 mt-1">Choose the patient&apos;s blood group</div>
					</Show>
				</div>

				<div>
					<div className="text-sm font-medium text-gray-700 mb-2">Hospital or Area</div>
					<LocationAutoComplete
						endpoint="/api/v1/public/locations"
						size="large"
						placeholder="Search hospital, town or PIN code"
						onSelectLocation={(value) => edit(setPlace)((Array.isArray(value) ? value[0] : value) ?? null)}
					/>
					<Show IF={showErrors && !place}>
						<div className="text-xs text-red-500 mt-1">Search and pick the hospital or the nearest town</div>
					</Show>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4">
					<div>
						<div className="text-sm font-medium text-gray-700 mb-2">Units</div>
						<InputNumber size="large" min={1} max={10} value={units} onChange={(value) => edit(setUnits)(value ?? 1)} className="!w-full sm:!w-24" aria-label="Units of Blood" />
					</div>
					<div>
						<div className="text-sm font-medium text-gray-700 mb-2">Needed</div>
						<Segmented
							block
							size="large"
							value={when}
							onChange={(value) => edit(setWhen)(value as TWhen)}
							options={[
								{label: "Today", value: "today"},
								{label: "Tomorrow", value: "tomorrow"},
								{label: "Later", value: "later"},
							]}
						/>
					</div>
				</div>
				<Show IF={when === "later"}>
					<DatePicker
						size="large"
						className="w-full"
						placeholder="Pick the date"
						format="D MMM YYYY"
						value={laterDate}
						onChange={edit(setLaterDate)}
						disabledDate={(day) => day.isBefore(dayjs().add(2, "day"), "day") || day.isAfter(dayjs().add(60, "day"))}
					/>
					<Show IF={showErrors && !laterDate}>
						<div className="text-xs text-red-500 -mt-3">Pick the date blood is needed</div>
					</Show>
				</Show>

				<Show IF={!match}>
					<Button type="primary" size="large" block loading={checking} onClick={findDonors} className="!h-12 !font-semibold">
						Find Donors Near the Hospital
					</Button>
				</Show>

				<Show IF={!!match}>
					<div className={`rounded-xl p-4 ${match?.ngos ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`} aria-live="polite">
						{match?.ngos ? (
							<>
								<div className="flex items-start gap-2 font-semibold text-ink">
									<CheckCircleFilled className="!text-green-600 mt-1" />
									<span>
										{match.ngos} verified NGO{match.ngos > 1 ? "s" : ""} serve{match.ngos > 1 ? "" : "s"} this location
									</span>
								</div>
								<p className="text-sm text-gray-600 mt-1 ml-6 mb-0">
									{exactDonors > 0 ? `${exactDonors} ${groupLabel}donor${exactDonors > 1 ? "s" : ""}` : `No ${groupLabel}donors listed yet`}
									{compatibleOthers > 0 ? `, plus ${compatibleOthers} donor${compatibleOthers > 1 ? "s" : ""} of other groups who can give to ${bloodGroup}` : ""}. The NGO
									{match.ngos > 1 ? "s" : ""} will call the right donors for you.
								</p>
							</>
						) : (
							<div className="flex items-start gap-2">
								<InfoCircleFilled className="!text-amber-500 mt-1" />
								<div>
									<div className="font-semibold text-ink">No NearBlood NGO serves this location yet</div>
									<p className="text-sm text-gray-600 mt-1 mb-0">You can still send the request. Our team sees every request.</p>
								</div>
							</div>
						)}
					</div>
					<Button type="primary" size="large" block onClick={continueRequest} className="!h-12 !font-semibold">
						{status === "authenticated" ? "Continue to Patient Details" : "Continue: Sign In to Send"}
					</Button>
					<p className="text-xs text-gray-500 text-center -mt-2 mb-0">
						<EnvironmentOutlined /> Next: patient name, age and your phone number. About 2 minutes.
					</p>
				</Show>
			</div>
		</div>
	);
};

export default QuickRequestForm;
