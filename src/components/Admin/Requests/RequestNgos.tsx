import React, {useState} from "react";
import dayjs from "dayjs";
import {Alert, Button, Select, Tag} from "antd";
import type {ColumnsType} from "antd/es/table";
import ResponsiveTable from "@/components/ResponsiveTable";
import Show from "@/components/Show";
import type {IAdminRequestNgo} from "@/types/adminRequestTypes";

type RequestNgosProps = {ngos: IAdminRequestNgo[]; directNgoId?: string | null; canAct: boolean; busy: boolean; onSend: (organisationId: string) => Promise<boolean>; onRemind: (organisationId: string) => void};

const distance = (km: number | null) => (km === null ? "Distance unknown" : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`);

// NGOs that cover the hospital or already have the request, and a way to send it to any other
const RequestNgos: React.FC<RequestNgosProps> = ({ngos, directNgoId, canAct, busy, onSend, onRemind}) => {
	const [chosen, setChosen] = useState<string>();
	const shown = ngos.filter((ngo) => ngo.alertedAt || (directNgoId ? ngo.id === directNgoId : ngo.inRange));
	const others = ngos.filter((ngo) => !ngo.alertedAt);

	const columns: ColumnsType<IAdminRequestNgo> = [
		{
			title: "NGO",
			key: "ngo",
			render: (_, ngo) => (
				<div>
					<div className="font-medium">{ngo.name}</div>
					<div className="text-xs text-gray-500">{ngo.phone ?? "No phone"}</div>
				</div>
			),
		},
		{
			title: "Distance",
			key: "distance",
			render: (_, ngo) => (
				<div>
					<div className="whitespace-nowrap">{distance(ngo.distanceKm)}</div>
					{!ngo.inRange && <div className="text-xs text-gray-500">Outside its area</div>}
				</div>
			),
		},
		{
			title: "Matching Donors",
			key: "donors",
			render: (_, ngo) => (
				<div>
					<Tag color={ngo.freeDonors ? "green" : "red"} className="!m-0">
						{ngo.freeDonors} free to give
					</Tag>
					<div className="text-xs text-gray-500 mt-1">{ngo.matchingDonors} with a matching group</div>
				</div>
			),
		},
		{
			title: "Alerted",
			key: "alerted",
			render: (_, ngo) => (
				<div>
					<div>{ngo.alertedAt ? dayjs(ngo.alertedAt).format("D MMM, h:mm A") : "Not alerted"}</div>
					<div className="text-xs text-gray-500">{ngo.viewedAt ? `Active ${dayjs(ngo.viewedAt).format("D MMM, h:mm A")}` : ngo.alertedAt ? "Hasn't opened it" : ""}</div>
				</div>
			),
		},
		...(canAct
			? [
					{
						title: "Action",
						key: "action",
						render: (_: unknown, ngo: IAdminRequestNgo) =>
							ngo.alertedAt ? (
								<Button disabled={busy} onClick={() => onRemind(ngo.id)}>
									Remind
								</Button>
							) : (
								<Button disabled={busy} onClick={() => onSend(ngo.id)}>
									Send
								</Button>
							),
					},
				]
			: []),
	];

	return (
		<div>
			<Show IF={!shown.length}>
				<Alert type="warning" showIcon className="!mb-4" message="No NGO covers this hospital" description={canAct ? "Send the request to the nearest NGO that can help, below." : undefined} />
			</Show>
			<Show IF={!!shown.length}>
				<ResponsiveTable rowKey="id" size="small" columns={columns} dataSource={shown} pagination={false} />
			</Show>

			<Show IF={canAct && !directNgoId}>
				<div className="mt-5">
					<div className="text-sm font-medium mb-2">Send to another NGO</div>
					<div className="flex flex-wrap gap-2">
						<Select
							showSearch
							optionFilterProp="label"
							className="!w-full sm:!w-[440px]"
							placeholder="Choose an NGO, nearest first"
							value={chosen}
							onChange={setChosen}
							options={others.map((ngo) => ({value: ngo.id, label: `${ngo.name ?? "NGO"} (${distance(ngo.distanceKm)}, ${ngo.freeDonors} matching donor${ngo.freeDonors === 1 ? "" : "s"} free)`}))}
						/>
						<Button
							type="primary"
							disabled={!chosen || busy}
							onClick={async () => {
								if (chosen && (await onSend(chosen))) setChosen(undefined);
							}}
						>
							Send Request
						</Button>
					</div>
				</div>
			</Show>
			<Show IF={!!directNgoId}>
				<div className="mt-4 text-sm text-gray-600">This request came through the NGO&apos;s own link, so it stays with that NGO.</div>
			</Show>
		</div>
	);
};

export default RequestNgos;
