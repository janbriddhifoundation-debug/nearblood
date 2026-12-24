"use client";

import NoNgoNotice from "@/components/NoNgoNotice";
import RequestStatusActions from "@/components/RequestStatusActions";
import {getRequestStatus} from "@/data/RequestStatus";
import Show from "@/components/Show";
import UrgencyTag from "@/components/UrgencyTag";
import {IBloodRequest} from "@/types/bloodRequestTypes";
import {LeftOutlined, UserOutlined, HeartOutlined} from "@ant-design/icons";
import {Alert, Avatar, Button, Card, Divider, Image, Tag} from "antd";
import axios from "axios";
import dayjs from "dayjs";
import {useRouter} from "next/navigation";
import React, {useCallback, useEffect, useState} from "react";

const Box = ({label, value}: {label: string; value: string | React.ReactNode}) => (
	<div className="bg-gray-50 rounded-xl px-4 py-3 flex flex-col">
		<span className="text-sm text-gray-600 font-semibold">{label}</span>
		<span className="text-sm md:text-base font-medium text-gray-900 mt-1 min-h-[20px]">{value ?? "-"}</span>
	</div>
);

const UserRequestDetailsView = ({id}: {id: string}) => {
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [requestData, setRequestData] = useState<IBloodRequest>({} as IBloodRequest);

	const fetchData = useCallback(async () => {
		try {
			setLoading(true);
			const res = await axios.get(`/api/v1/user/requests/${id}`);
			setRequestData(res.data.request);
		} catch (error) {
			console.error("Error fetching data:", error);
		} finally {
			setLoading(false);
		}
	}, [id]);

	useEffect(() => {
		fetchData();
	}, [fetchData]);

	if (loading) {
		return (
			<div className="mx-auto">
				<h2>Loading...</h2>
			</div>
		);
	}

	return (
		<div>
			<div className="flex justify-between items-center w-full mb-8">
				<div className="flex flex-col md:flex-row items-start md:items-center md:gap-4 flex-wrap">
					<div className="font-semibold text-md md:text-lg">Request Details (#{requestData.id})</div>

					<div>
						<Show IF={!!requestData?.status}>
							<Tag color={getRequestStatus(requestData.status).color}>{getRequestStatus(requestData.status).label}</Tag>
						</Show>
					</div>
				</div>

				<div className="flex gap-2">
					<Show IF={requestData?.status === "REQUEST_CLOSED"}>
						<Button type="primary" icon={<HeartOutlined />} onClick={() => router.push(`/user/request/${requestData?.id}/donate`)}>
							Thank the NGO
						</Button>
					</Show>
					<Button icon={<LeftOutlined />} onClick={() => router.back()}>
						<span className="hidden md:block">Back to History</span>
					</Button>
				</div>
			</div>

			<Show IF={!!requestData.noNgoNearby}>
				<NoNgoNotice sent className="!mb-6" />
			</Show>
			<Show IF={!!requestData.Organisation?.name}>
				<Alert type="info" showIcon className="!mb-6" message={`Sent directly to ${requestData.Organisation?.name}`} />
			</Show>

			<Show IF={!!requestData.id}>
				<RequestStatusActions requestId={String(requestData.id)} status={requestData.status} requirementDate={requestData.requirementDate} proofRejected={requestData.proofRejected} onChanged={fetchData} />
			</Show>

			{/* Patient Information */}
			<Divider orientation="left">Patient Information</Divider>

			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<Box label="Patient Name" value={requestData.patientName} />
				<Box label="Relation to Patient" value={requestData.relWRequester} />
			</div>

			<div className="grid grid-cols-2 gap-4 mt-4">
				<Box label="Age" value={requestData.age} />
				<Box label="Gender" value={requestData.gender} />
			</div>

			<div className="mt-4">
				<Box label="Address" value={requestData.patientAddress} />
			</div>

			{/* Hospital & Blood Details */}
			<Divider orientation="left" className="mt-8">
				Hospital & Blood Details
			</Divider>

			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<Box label="Hospital Name" value={requestData.hospital} />
				<Box label="Hospital Reg. No" value={requestData.hospitalRegNo} />
			</div>

			<div className="grid grid-cols-2 gap-4 mt-4">
				<Box label="Blood Group" value={requestData.bloodGroup} />
				<Box label="Units Needed" value={requestData.units} />
			</div>

			<div className="mt-4">
				<Box label="How Urgent" value={<UrgencyTag urgency={requestData.urgency} />} />
			</div>

			<div className="mt-4">
				<Box label="Reason" value={requestData.reason} />
			</div>

			{/* Timing & Contact */}
			<Divider orientation="left" className="mt-8">
				Timing & Contact
			</Divider>

			<div className="grid grid-cols-2 gap-4">
				<Box label="Date Needed" value={requestData.requirementDate ? dayjs(requestData.requirementDate).format("D MMM YYYY") : "-"} />
				<Box label="Time of Requirement" value={requestData.requirementDate ? dayjs(requestData.requirementDate).format("h:mm A") : "-"} />
			</div>

			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
				<Box label="Contact Number" value={requestData.contact} />
				<Box label="Location" value={requestData.locationName} />
			</div>

			{/* Notes */}
			<Show IF={!!requestData.notes}>
				<Divider orientation="left" className="mt-8">
					Additional Notes
				</Divider>
				<Card type="inner" size="small">
					{requestData.notes}
				</Card>
			</Show>

			{/* Donors */}
			<Divider orientation="left" className="mt-8">
				Donors
			</Divider>

			<Show IF={!requestData.RequestDonors?.length}>
				<Alert message="No donor confirmed yet. Their details appear here once the NGO confirms them." type="info" />
			</Show>
			{requestData.RequestDonors?.map((item, idx) => (
				<Card type="inner" key={idx} className="mb-3">
					<div className="flex flex-col md:flex-row justify-between gap-4">
						<div className="flex items-center gap-3">
							<Avatar shape="square" size={40} src={item?.Donor?.photo || undefined} icon={<UserOutlined />} />
							<div>
								<div className="font-semibold text-sm text-gray-800">
									{item?.Donor?.name} • <span className="text-red-500">{item?.Donor?.bloodGroup}</span>
								</div>
								<div className="text-xs text-gray-500">
									Phone: {item?.Donor?.phone} • {item?.Donor?.address}
								</div>
							</div>
						</div>

						<div className="md:text-right">
							<div className="font-semibold text-sm text-gray-800">{item?.Organisation?.name}</div>
							<div className="text-xs text-gray-500">{item?.Organisation?.address}</div>
						</div>
					</div>
				</Card>
			))}

			{/* Donation Proof */}
			<Divider orientation="left" className="mt-8">
				Blood Donation Proof
			</Divider>

			<Show IF={!!requestData.DonationProof?.length}>
				<Card type="inner" size="small">
					<div className="flex gap-4 flex-wrap">
						{requestData.DonationProof?.map((item) => (
							<Image key={item.url} width={150} src={item.url} alt="donation proof" className="rounded" />
						))}
					</div>
				</Card>
			</Show>

			<Show IF={!requestData.DonationProof?.length}>
				<Alert message="No donation proof available" type="info" className="mt-4" />
			</Show>

			{/* Feedback */}
			<Show IF={!!requestData.feedback}>
				<Divider orientation="left" className="mt-8">
					User Feedback
				</Divider>
				<Card type="inner" size="small">
					{requestData.feedback}
				</Card>
			</Show>
		</div>
	);
};

export default UserRequestDetailsView;
