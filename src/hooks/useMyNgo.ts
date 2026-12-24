"use client";

import {useEffect, useState} from "react";
import axios from "axios";
import {useSession} from "next-auth/react";

// The signed-in NGO's id and public name, for its share links
export function useMyNgo() {
	const {data: session} = useSession();
	const organisationId = session?.user?.organisationId;
	const [name, setName] = useState("our NGO");

	useEffect(() => {
		if (!organisationId) return;
		axios
			.get(`/api/v1/public/ngos/${organisationId}`)
			.then(({data}) => data?.ngo?.name && setName(data.ngo.name))
			.catch(() => undefined);
	}, [organisationId]);

	return {organisationId, name};
}
