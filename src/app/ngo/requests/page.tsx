"use client";

import {getErrorMessage} from "@/utils/getErrorMessage";
import {Input, message} from "antd";
import axios from "axios";
import React, {useEffect, useState, useCallback} from "react";
import {debounce} from "lodash";
// import * as Sentry from "@sentry/nextjs";
import NgoRequestsTable from "@/components/NgoRequestsTable";
import RequestDetailsModal from "@/components/RequestDetailsModal";
import AssignDonorModal from "@/components/AssignDonorModal";
import PageHeader from "@/components/PageHeader";
import RequestLinkCard from "@/components/Ngo/RequestLinkCard";

const Page = () => {
	const [loading, setLoading] = useState(false);
	const [searchValue, setSearchValue] = useState("");
	const [requests, setRequests] = useState<Record<string, unknown>[]>([]);
	const [isRequestDetailsModalOpen, setRequestDetailsModalOpen] = useState(false);
	const [requestDetailsModalData, setRequestDetailsModalData] = useState<Record<string, unknown> | null>(null);
	const [isAssignDonorModalOpen, setIsAssignDonorModalOpen] = useState(false);
	const [assignDonorModalData, setAssignDonorModalData] = useState<Record<string, unknown> | null>(null);

	// Debounced search value using lodash.debounce
	const [debouncedSearchValue, setDebouncedSearchValue] = useState("");

	// eslint-disable-next-line react-hooks/exhaustive-deps
	const debouncedSetSearchValue = useCallback(
		debounce((val: string) => {
			setDebouncedSearchValue(val);
		}, 500),
		[],
	);

	const fetchRequests = async (search: string) => {
		try {
			setLoading(true);
			const url = search ? `/api/v1/ngo/requests?search=${encodeURIComponent(search)}` : `/api/v1/ngo/requests`;
			const {data} = await axios.get(url);
			setRequests(data?.requests);
		} catch (error) {
			// Sentry.captureException(error);
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		debouncedSetSearchValue(searchValue);
		return () => {
			debouncedSetSearchValue.cancel();
		};
	}, [searchValue, debouncedSetSearchValue]);

	useEffect(() => {
		fetchRequests(debouncedSearchValue);
	}, [debouncedSearchValue]);

	return (
		<div className="dashboard-page">
			<PageHeader title="Blood Requests" description="Blood requests from hospitals in the areas your NGO covers, and those sent to you through your link. Choose Find Donors to ask your matching donors by email, then confirm the ones who say yes." />

			<RequestLinkCard />

			<div className="flex flex-wrap gap-2 mb-6 items-center">
				<Input placeholder="Search by patient name" value={searchValue} onChange={(e) => setSearchValue(e.target.value)} allowClear className="!w-full sm:!w-[280px]" />
			</div>

			<NgoRequestsTable
				loading={loading}
				requests={requests}
				onViewDetailsClick={(request) => {
					setRequestDetailsModalData(request);
					setRequestDetailsModalOpen(true);
				}}
				onAssignDonorClick={(request) => {
					setAssignDonorModalData(request);
					setIsAssignDonorModalOpen(true);
				}}
			/>
			<RequestDetailsModal
				data={requestDetailsModalData}
				isModalOpen={isRequestDetailsModalOpen}
				handleCancel={() => {
					setRequestDetailsModalOpen(false);
					setRequestDetailsModalData(null);
				}}
			/>
			<AssignDonorModal
				requestData={assignDonorModalData}
				isModalOpen={isAssignDonorModalOpen}
				onChanged={() => fetchRequests(debouncedSearchValue)}
				handleCancel={() => {
					setIsAssignDonorModalOpen(false);
					setAssignDonorModalData(null);
				}}
			/>
		</div>
	);
};

export default Page;
