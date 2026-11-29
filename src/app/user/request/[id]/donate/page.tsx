"use client";

import {useParams} from "next/navigation";
import DonateToNgoView from "@/views/DonateToNgoView";

const Page = () => {
	const {id} = useParams<{id: string}>();
	return <DonateToNgoView requestId={id} />;
};

export default Page;
