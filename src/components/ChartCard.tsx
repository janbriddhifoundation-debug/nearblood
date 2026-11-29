"use client";

import React, {useState} from "react";
import {Card, Segmented, Table} from "antd";
import type {ColumnsType} from "antd/es/table";

// Brand chart colours, validated for colour-blind separation and 3:1 contrast on white (dataviz skill validator).
export const CHART_COLORS = {
	brand: "#dc2626",
	series1: "#2a78d6",
	series2: "#eb6834",
	grid: "#eeeeee",
	axis: "#6b7280",
};

export const CHART_AXIS_PROPS = {stroke: CHART_COLORS.axis, fontSize: 12, tickLine: false, axisLine: false} as const;

interface ChartCardProps<T> {
	title: string;
	subtitle?: string;
	height?: number;
	data: T[];
	columns: ColumnsType<T>;
	rowKey: keyof T & string;
	children: React.ReactNode;
}

// Card with a chart and the same numbers as a table (for screen readers, print and exact values)
function ChartCard<T extends object>({title, subtitle, height = 280, data, columns, rowKey, children}: ChartCardProps<T>) {
	const [view, setView] = useState<"chart" | "table">("chart");

	return (
		<Card
			className="!rounded-xl h-full"
			title={
				<div className="py-1">
					<div>{title}</div>
					{subtitle && <div className="text-xs font-normal text-gray-500">{subtitle}</div>}
				</div>
			}
			extra={
				<Segmented
					size="small"
					value={view}
					onChange={(value) => setView(value as "chart" | "table")}
					options={[
						{label: "Chart", value: "chart"},
						{label: "Table", value: "table"},
					]}
				/>
			}>
			{view === "chart" ? <div style={{height}}>{children}</div> : <Table rowKey={rowKey} size="small" columns={columns} dataSource={data} pagination={false} scroll={{y: height}} />}
		</Card>
	);
}

export default ChartCard;
