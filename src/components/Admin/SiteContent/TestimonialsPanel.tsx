"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {Alert, Avatar, Button, Card, Empty, Input, InputNumber, Modal, Popconfirm, Space, Switch, Tag, message} from "antd";
import type {ColumnsType} from "antd/es/table";
import {DeleteOutlined, EditOutlined, PlusOutlined} from "@ant-design/icons";
import SiteImageUpload from "./SiteImageUpload";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import type {TTestimonialInput} from "@/validationSchema/siteContentSchema";
import ResponsiveTable from "@/components/ResponsiveTable";

type TTestimonial = TTestimonialInput & {id: string; imageUrl: string | null};
type TFeedback = {id: string; feedback: string; updatedAt: string; locationName: string | null; user: {name: string | null; email: string}};

const EMPTY: TTestimonialInput = {name: "", designation: "", quote: "", photoFilekey: null, isPublished: true, sortOrder: 0};

// Success stories for the home page slider, plus requesters' feedback to draw from
const TestimonialsPanel = () => {
	const [loading, setLoading] = useState(false);
	const [rows, setRows] = useState<TTestimonial[]>([]);
	const [feedback, setFeedback] = useState<TFeedback[]>([]);
	const [editing, setEditing] = useState<{id: string | null; values: TTestimonialInput; imageUrl: string | null} | null>(null);
	const [saving, setSaving] = useState(false);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const [testimonials, feedbackResponse] = await Promise.all([axios.get("/api/v1/admin/site-content/testimonials"), axios.get("/api/v1/admin/site-content/feedback")]);
			setRows(testimonials.data.data ?? []);
			setFeedback(feedbackResponse.data.data ?? []);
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
			if (editing.id) await axios.put(`/api/v1/admin/site-content/testimonials/${editing.id}`, editing.values);
			else await axios.post("/api/v1/admin/site-content/testimonials", editing.values);
			message.success("Saved");
			setEditing(null);
			void load();
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	const remove = async (row: TTestimonial) => {
		try {
			await axios.delete(`/api/v1/admin/site-content/testimonials/${row.id}`);
			message.success("Removed");
			void load();
		} catch (error) {
			message.error(getErrorMessage(error));
		}
	};

	const update = (patch: Partial<TTestimonialInput>) => setEditing((prev) => (prev ? {...prev, values: {...prev.values, ...patch}} : prev));

	const columns: ColumnsType<TTestimonial> = [
		{
			title: "Person",
			key: "person",
			width: 220,
			render: (_, row) => (
				<div className="flex items-center gap-3">
					<Avatar src={row.imageUrl ?? undefined}>{row.name.charAt(0)}</Avatar>
					<div>
						<div className="font-medium">{row.name}</div>
						<div className="text-xs text-gray-500">{row.designation}</div>
					</div>
				</div>
			),
		},
		{title: "Story", dataIndex: "quote", ellipsis: true},
		{title: "Order", dataIndex: "sortOrder", width: 70},
		{title: "Published", dataIndex: "isPublished", width: 100, render: (value: boolean) => (value ? <Tag color="green">Yes</Tag> : <Tag>Draft</Tag>)},
		{
			title: "",
			key: "actions",
			width: 110,
			render: (_, row) => (
				<Space>
					<Button size="small" icon={<EditOutlined />} onClick={() => setEditing({id: row.id, values: {name: row.name, designation: row.designation ?? "", quote: row.quote, photoFilekey: row.photoFilekey ?? null, isPublished: row.isPublished, sortOrder: row.sortOrder}, imageUrl: row.imageUrl})} aria-label="Edit" />
					<Popconfirm title="Remove This Story?" onConfirm={() => remove(row)}>
						<Button size="small" danger icon={<DeleteOutlined />} aria-label="Remove" />
					</Popconfirm>
				</Space>
			),
		},
	];

	return (
		<div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
			<div className="xl:col-span-2">
				<div className="flex justify-between items-center mb-4">
					<span className="text-sm text-gray-600">Stories shown in the home page slider.</span>
					<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({id: null, values: {...EMPTY, sortOrder: rows.length}, imageUrl: null})}>
						Add Story
					</Button>
				</div>
				<ResponsiveTable rowKey="id" columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{x: 700}} locale={{emptyText: "No stories yet"}} />
			</div>

			<Card size="small" className="!rounded-xl" title="Feedback from Requesters">
				<Alert className="!mb-3" type="info" showIcon message="Ask the person before publishing their words, and use only a first name if they prefer." />
				{feedback.length === 0 ? (
					<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No feedback yet" />
				) : (
					<div className="space-y-3 max-h-[520px] overflow-y-auto">
						{feedback.map((item) => (
							<div key={item.id} className="border-b border-gray-100 pb-3">
								<p className="text-sm text-gray-700 mb-1">&ldquo;{item.feedback}&rdquo;</p>
								<div className="flex items-center justify-between gap-2">
									<span className="text-xs text-gray-500">
										{item.user.name ?? item.user.email} · {dayjs(item.updatedAt).format("DD MMM YYYY")}
									</span>
									<Button size="small" type="link" onClick={() => setEditing({id: null, values: {...EMPTY, name: item.user.name?.split(" ")[0] ?? "", designation: item.locationName ? `Patient's Family, ${item.locationName.split(",")[0]}` : "Patient's Family", quote: item.feedback, isPublished: false, sortOrder: rows.length}, imageUrl: null})}>
										Use as story
									</Button>
								</div>
							</div>
						))}
					</div>
				)}
			</Card>

			<Modal title={editing?.id ? "Edit story" : "Add story"} open={!!editing} onCancel={() => setEditing(null)} onOk={save} okText="Save" confirmLoading={saving} destroyOnHidden>
				{editing && (
					<div className="space-y-4 py-2">
						<SiteImageUpload imageUrl={editing.imageUrl} label="Upload Photo (Optional)" onUploaded={(filekey, url) => setEditing((prev) => (prev ? {...prev, imageUrl: url, values: {...prev.values, photoFilekey: filekey}} : prev))} />
						<div className="grid grid-cols-2 gap-3">
							<div>
								<label className="block font-medium mb-1 text-gray-600">Name</label>
								<Input value={editing.values.name} onChange={(e) => update({name: e.target.value})} />
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Who they are</label>
								<Input value={editing.values.designation} onChange={(e) => update({designation: e.target.value})} placeholder="Patient's son, Guwahati" />
							</div>
						</div>
						<div>
							<label className="block font-medium mb-1 text-gray-600">Story</label>
							<Input.TextArea rows={5} maxLength={600} showCount value={editing.values.quote} onChange={(e) => update({quote: e.target.value})} />
						</div>
						<div className="flex items-center gap-6">
							<span className="flex items-center gap-2">
								Order <InputNumber min={0} max={999} value={editing.values.sortOrder} onChange={(value) => update({sortOrder: value ?? 0})} />
							</span>
							<span className="flex items-center gap-2">
								Published <Switch checked={editing.values.isPublished} onChange={(isPublished) => update({isPublished})} />
							</span>
						</div>
					</div>
				)}
			</Modal>
		</div>
	);
};

export default TestimonialsPanel;
