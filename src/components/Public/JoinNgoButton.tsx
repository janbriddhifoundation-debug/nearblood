"use client";

import React, {useEffect} from "react";
import {signIn, useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
import {Button, message} from "antd";
import {HeartFilled} from "@ant-design/icons";
import {isPersonalRole} from "@/utils/roleRoutes";
import {rememberJoinNgo} from "@/utils/joinNgo";

// "Join as a donor" on an NGO's invite page. Remembers the NGO so registration can preselect it,
// even when the person signs in with Google and chooses a role first.
const JoinNgoButton = ({organisationId, ngoName}: {organisationId: string; ngoName: string}) => {
	const {data: session, status} = useSession();
	const router = useRouter();

	useEffect(() => {
		rememberJoinNgo(organisationId);
	}, [organisationId]);

	const handleJoin = () => {
		rememberJoinNgo(organisationId);

		if (status !== "authenticated") {
			signIn("google", {callbackUrl: `/join/${organisationId}?intent=donor`});
			return;
		}

		const role = session?.user?.role;
		if (!role) {
			message.info("Please choose \"Donor\" in the pop-up to continue");
			return;
		}
		if (!isPersonalRole(role)) {
			message.info("NGO and admin accounts can't register as donors. Please sign in with a personal Google account.");
			return;
		}
		if (session?.user?.donorId) {
			message.info("You are already registered as a donor");
			router.push("/donor/dashboard");
			return;
		}
		router.push(`/donor/registration?ngo=${organisationId}`);
	};

	return (
		<Button type="primary" size="large" icon={<HeartFilled />} onClick={handleJoin} loading={status === "loading"} className="!h-[52px] !px-8 !font-semibold">
			Join {ngoName} as a donor
		</Button>
	);
};

export default JoinNgoButton;
