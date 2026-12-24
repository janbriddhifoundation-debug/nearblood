"use client";

import React, {useState} from "react";
import {Button, Checkbox, Result, message} from "antd";
import axios from "axios";
import Show from "@/components/Show";
import {getErrorMessage} from "@/utils/getErrorMessage";

type DonorAnswerProps = {token: string; ngoName: string; initialStatus: "ASKED" | "ACCEPTED" | "DECLINED"; suggested: "yes" | "no" | null};

// The donor's answer. Opening the link never answers by itself (mail scanners open links); a tap does.
const DonorAnswer: React.FC<DonorAnswerProps> = ({token, ngoName, initialStatus, suggested}) => {
	const [status, setStatus] = useState(initialStatus);
	const [changing, setChanging] = useState(false);
	const [pause, setPause] = useState(false);
	const [busy, setBusy] = useState<"yes" | "no" | null>(null);

	const send = async (answer: "yes" | "no") => {
		try {
			setBusy(answer);
			const {data} = await axios.post<{status: "ACCEPTED" | "DECLINED"}>(`/api/v1/public/donor-response/${token}`, {answer, pauseRequests: answer === "no" && pause});
			setStatus(data.status);
			setChanging(false);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setBusy(null);
		}
	};

	if (status !== "ASKED" && !changing) {
		const yes = status === "ACCEPTED";
		return (
			<Result
				className="!px-0 !pb-0"
				status={yes ? "success" : "info"}
				title={yes ? "Thank you!" : "Thanks for telling us"}
				subTitle={yes ? `${ngoName} will call you to confirm. Please don't travel to the hospital before that.` : `${ngoName} will ask someone else this time.`}
				extra={
					<Button type="link" onClick={() => setChanging(true)}>
						Change my answer
					</Button>
				}
			/>
		);
	}

	const noFirst = suggested === "no";
	return (
		<div className="mt-8">
			<div className={`flex gap-3 ${noFirst ? "flex-col-reverse sm:flex-row-reverse sm:justify-end" : "flex-col sm:flex-row"}`}>
				<Button size="large" type={noFirst ? "default" : "primary"} className="!h-[52px] !px-8 !font-semibold" loading={busy === "yes"} disabled={busy === "no"} onClick={() => send("yes")}>
					I Can Donate
				</Button>
				<Button size="large" type={noFirst ? "primary" : "default"} className="!h-[52px] !px-8 !font-semibold" loading={busy === "no"} disabled={busy === "yes"} onClick={() => send("no")}>
					Not This Time
				</Button>
			</div>
			<Show IF={noFirst}>
				<Checkbox className="!mt-4" checked={pause} onChange={(event) => setPause(event.target.checked)}>
					Don&apos;t ask me for now
				</Checkbox>
			</Show>
			<p className="!mt-4 !mb-0 text-sm text-gray-500">Say yes only if you feel well and can reach the hospital in time.</p>
		</div>
	);
};

export default DonorAnswer;
