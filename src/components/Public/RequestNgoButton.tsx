"use client";

import React from "react";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {Button, message} from "antd";
import {HeartFilled} from "@ant-design/icons";
import {useSignIn} from "@/hooks/useSignIn";
import {isPersonalRole} from "@/utils/roleRoutes";
import {getNgoRequestSignInPath, getRequestFormPath} from "@/utils/requestLink";

// "Request blood" on an NGO's request page. The NGO travels in the URL, so it survives sign-in.
const RequestNgoButton = ({organisationId}: {organisationId: string}) => {
	const {data: session, status} = useSession();
	const router = useRouter();
	const startSignIn = useSignIn();
	const role = session?.user?.role;

	if (role && !isPersonalRole(role)) {
		return <p className="text-sm text-gray-500">You&apos;re signed in with an NGO, company or admin account. Sign in with a personal Google account to request blood.</p>;
	}

	const handleRequest = () => {
		// AuthButtons (in the page header) sets up a new account as a requester and opens the form
		if (status !== "authenticated") startSignIn(getNgoRequestSignInPath(organisationId));
		else if (!role) message.info("Please choose \"I Need Blood\" in the pop-up to continue");
		else router.push(getRequestFormPath(organisationId));
	};

	return (
		<Button type="primary" size="large" icon={<HeartFilled />} onClick={handleRequest} loading={status === "loading"} className="!h-[52px] !px-8 !font-semibold">
			Request Blood
		</Button>
	);
};

export default RequestNgoButton;
