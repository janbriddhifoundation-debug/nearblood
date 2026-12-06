"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import {Button, Checkbox, Input, InputNumber, Modal, Popconfirm, Space, Switch, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {DeleteOutlined, EditOutlined, PlusOutlined} from "@ant-design/icons";
import SiteImageUpload from "./SiteImageUpload";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import type {TSupporterInput} from "@/validationSchema/siteContentSchema";
import ResponsiveTable from "@/components/ResponsiveTable";

type TSupporter = TSupporterInput & {id: string; imageUrl: string | null};

const EMPTY: TSupporterInput = {name: "", logoFilekey: "", websiteUrl: "", showOnCertificate: true, showOnHomepage: true, sortOrder: 0, isActive: true};

// "Supported by" partner logos for certificates and the home page
const SupportersPanel = () => {
	const [loading, setLoading] = useState(false);
	const [rows, setRows] = useState<TSupporter[]>([]);
	const [editing, setEditing] = useState<{id: string | null; values: TSupporterInput; imageUrl: string | null} | null>(null);
	const [saving, setSaving] = useState(false);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get("/api/v1/admin/site-content/supporters");
			setRows(data.data ?? []);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const save = async () => {
		if (!editing) return;
		try {
			setSaving(true);
			if (editing.id) await axios.put(`/api/v1/admin/site-content/supporters/${editing.id}`, editing.values);
			else await axios.post("/api/v1/admin/site-content/supporters", editing.values);
			message.success("Saved");
			setEditing(null);
			void load();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const remove = async (row: TSupporter) => {
		try {
			await axios.delete(`/api/v1/admin/site-content/supporters/${row.id}`);
			message.success("Removed");
			void load();
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const update = (patch: Partial<TSupporterInput>) => setEditing((prev) => (prev ? {...prev, values: {...prev.values, ...patch}} : prev));

	const columns: ColumnsType<TSupporter> = [
		{
			title: "Logo",
			key: "logo",
			width: 140,
			// eslint-disable-next-line @next/next/no-img-element
			render: (_, row) => (row.imageUrl ? <img src={row.imageUrl} alt={row.name} className="max-h-10 max-w-[110px] object-contain" /> : "-"),
		},
		{title: "Name", dataIndex: "name"},
		{
			title: "Shown On",
			key: "placement",
			width: 220,
			render: (_, row) => (
				<Space size={4}>
					{row.showOnCertificate && <Tag>Certificates</Tag>}
					{row.showOnHomepage && <Tag>Home Page</Tag>}
				</Space>
			),
		},
		{title: "Order", dataIndex: "sortOrder", width: 80},
		{title: "Active", dataIndex: "isActive", width: 90, render: (value: boolean) => (value ? <Tag color="green">On</Tag> : <Tag>Off</Tag>)},
		{
			title: "",
			key: "actions",
			width: 120,
			render: (_, row) => (
				<Space>
					<Button size="small" icon={<EditOutlined />} onClick={() => setEditing({id: row.id, values: {name: row.name, logoFilekey: row.logoFilekey, websiteUrl: row.websiteUrl ?? "", showOnCertificate: row.showOnCertificate, showOnHomepage: row.showOnHomepage, sortOrder: row.sortOrder, isActive: row.isActive}, imageUrl: row.imageUrl})} aria-label="Edit" />
					<Popconfirm title={`Remove ${row.name}?`} onConfirm={() => remove(row)}>
						<Button size="small" danger icon={<DeleteOutlined />} aria-label="Remove" />
					</Popconfirm>
				</Space>
			),
		},
	];

	return (
		<div>
			<div className="flex justify-between items-center mb-4">
				<span className="text-sm text-gray-600">Organisations that support NearBlood. Their logos appear at the bottom of every donation certificate and/or on the home page.</span>
				<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({id: null, values: {...EMPTY, sortOrder: rows.length}, imageUrl: null})}>
					Add Supporter
				</Button>
			</div>
			<ResponsiveTable rowKey="id" columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{x: 700}} locale={{emptyText: "No supporters yet"}} />

			<Modal title={editing?.id ? "Edit supporter" : "Add supporter"} open={!!editing} onCancel={() => setEditing(null)} onOk={save} okText="Save" confirmLoading={saving} destroyOnHidden>
				{editing && (
					<div className="space-y-4 py-2">
						<SiteImageUpload imageUrl={editing.imageUrl} label="Upload Logo" onUploaded={(filekey, url) => setEditing((prev) => (prev ? {...prev, imageUrl: url, values: {...prev.values, logoFilekey: filekey}} : prev))} />
						<div>
							<label className="block font-medium mb-1 text-gray-600">Name</label>
							<Input value={editing.values.name} onChange={(e) => update({name: e.target.value})} />
						</div>
						<div>
							<label className="block font-medium mb-1 text-gray-600">Website (optional)</label>
							<Input value={editing.values.websiteUrl} onChange={(e) => update({websiteUrl: e.target.value})} placeholder="https://" />
						</div>
						<div className="flex flex-wrap gap-6">
							<Checkbox checked={editing.values.showOnCertificate} onChange={(e) => update({showOnCertificate: e.target.checked})}>
								Certificates
							</Checkbox>
							<Checkbox checked={editing.values.showOnHomepage} onChange={(e) => update({showOnHomepage: e.target.checked})}>
								Home Page
							</Checkbox>
						</div>
						<div className="flex items-center gap-6">
							<span className="flex items-center gap-2">
								Order <InputNumber min={0} max={999} value={editing.values.sortOrder} onChange={(value) => update({sortOrder: value ?? 0})} />
							</span>
							<span className="flex items-center gap-2">
								Active <Switch checked={editing.values.isActive} onChange={(isActive) => update({isActive})} />
							</span>
						</div>
					</div>
				)}
			</Modal>
		</div>
	);
};

export default SupportersPanel;
