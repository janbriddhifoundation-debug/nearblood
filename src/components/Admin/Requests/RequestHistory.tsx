import React from "react";
import dayjs from "dayjs";
import {Timeline} from "antd";
import {closeReasonLabel, REQUEST_EVENTS} from "@/data/RequestEvents";
import type {IAdminRequestEvent} from "@/types/adminRequestTypes";
import {waitingText} from "@/utils/waitingText";

const ACTOR_LABELS: Record<IAdminRequestEvent["actorType"], string> = {SYSTEM: "", REQUESTER: "the family", NGO: "the NGO", DONOR: "the donor", ADMIN: "our team"};

function describe({type, ngo, donor, detail}: IAdminRequestEvent) {
	const about = [donor, ngo].filter(Boolean).join(", ");
	if (type === "SENT") return ngo ? `Through the link of ${ngo}` : "";
	if (type === "CANCELLED") return closeReasonLabel(detail?.reason as string | undefined);
	if (type === "ASSIGNED") return detail?.to ? `To ${detail.to}` : "Nobody now";
	if (type === "REOPENED" || type === "DATE_CHANGED") return detail?.requirementDate ? `Needed by ${dayjs(String(detail.requirementDate)).format("D MMM YYYY, h:mm A")}` : "";
	if (type === "CERTIFICATE_ISSUED") return [detail?.certificateNumber, about].filter(Boolean).join(", ");
	if (type === "MESSAGE_RESENT") return String(detail?.message ?? "");
	return about;
}

// Every step of the request, oldest first
const RequestHistory = ({events}: {events: IAdminRequestEvent[]}) => {
	const start = events[0]?.at;

	return (
		<Timeline
			className="!pt-2"
			items={events.map((event) => {
				const text = describe(event);
				const by = event.actorName ?? ACTOR_LABELS[event.actorType];
				return {
					key: event.id,
					color: REQUEST_EVENTS[event.type]?.color ?? "gray",
					children: (
						<div>
							<div className="font-medium text-ink">{REQUEST_EVENTS[event.type]?.label ?? event.type}</div>
							{text && <div className="text-sm text-gray-600">{text}</div>}
							{!!event.detail?.note && <div className="text-sm text-gray-700 whitespace-pre-wrap rounded-lg bg-gray-50 px-3 py-2 my-1">{String(event.detail.note)}</div>}
							<div className="text-xs text-gray-500">
								{dayjs(event.at).format("D MMM YYYY, h:mm A")}
								{start && event.at !== start ? ` (${waitingText(dayjs(event.at).diff(start, "minute"))} after sending)` : ""}
								{by ? `, by ${by}` : ""}
							</div>
						</div>
					),
				};
			})}
		/>
	);
};

export default RequestHistory;
