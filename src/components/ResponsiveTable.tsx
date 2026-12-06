"use client";

import React, {useMemo} from "react";
import {Grid, Table} from "antd";
import type {TableProps} from "antd";

// Plain text of a column title, used as the field label when rows are shown as cards
function textOf(node: React.ReactNode): string {
	if (node === null || node === undefined || typeof node === "boolean") return "";
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(textOf).join("");
	if (React.isValidElement(node)) return textOf((node.props as {children?: React.ReactNode}).children);
	return "";
}

const ACTION_TITLE = /^actions?$/i;

// antd Table for dashboards. Below md each row becomes a card with "label: value" lines (no sideways scrolling);
// from md up, columns share the available width (text wraps; it only scrolls when it truly can't fit) and the Action column stays pinned right.
function ResponsiveTable<T extends object>({columns, scroll, className, ...props}: TableProps<T>) {
	const screens = Grid.useBreakpoint();
	const stacked = screens.md === false;

	const responsiveColumns = useMemo(
		() =>
			columns?.map((column, index) => {
				const label = typeof column.title === "function" ? "" : textOf(column.title as React.ReactNode).trim();
				const isAction = ACTION_TITLE.test(label) || column.key === "action" || column.key === "actions";
				const pinAction = !stacked && isAction && index === columns.length - 1;
				return {
					...column,
					fixed: stacked ? undefined : pinAction ? "right" : column.fixed,
					onCell: (record: T, rowIndex?: number) => {
						const own = (column.onCell?.(record, rowIndex) ?? {}) as React.TdHTMLAttributes<HTMLTableCellElement>;
						return {...own, "data-label": isAction ? "" : label, className: [own.className, isAction ? "nb-cell-action" : ""].filter(Boolean).join(" ")} as React.TdHTMLAttributes<HTMLTableCellElement>;
					},
				};
			}) as TableProps<T>["columns"],
		[columns, stacked],
	);

	return (
		<Table<T>
			{...props}
			columns={responsiveColumns}
			scroll={stacked ? undefined : {...scroll, x: true}}
			className={["nb-table", stacked ? "nb-table-stacked" : "", className ?? ""].filter(Boolean).join(" ")}
		/>
	);
}

export default ResponsiveTable;
