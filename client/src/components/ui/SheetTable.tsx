"use client";

import { type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { SelectionCheckbox } from "@/components/admin/SelectionCheckbox";
import { EmptyTable, TableSkeleton } from "@/components/admin/TableState";
import { Button } from "@/components/ui/Button";
import { SheetTableFilterButton } from "@/components/ui/sheet-table/SheetTableFilterButton";
import { SheetTablePagination } from "@/components/ui/sheet-table/SheetTablePagination";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { ColumnAlign, ColumnDef, HeaderWeight } from "@/hooks/ui/useColumns";
import { useSheetTableSelection } from "@/hooks/ui/useSheetTableSelection";
import { useSheetTableZoom } from "@/hooks/ui/useSheetTableZoom";
import type { PaginationMeta } from "@/types/admin";

const ALIGN_CLASS: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const WEIGHT_CLASS: Record<HeaderWeight, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

export interface SheetTableSelection {
  selectedIds: Set<string>;
  isAllSelected: boolean;
  onToggleRow: (id: string) => void;
  onToggleAll: () => void;
  selectAllLabel: string;
  selectRowLabel?: (id: string) => string;
}

export interface SheetTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  rowSelection?: SheetTableSelection;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: ReactNode;
}

export function SheetTable<T>({
  columns,
  data,
  rowKey,
  isLoading = false,
  error,
  onRetry,
  pagination,
  onPageChange,
  sortBy,
  sortOrder,
  onSort,
  onRowClick,
  rowSelection,
  emptyTitle,
  emptyDescription,
  toolbar,
}: SheetTableProps<T>) {
  const { t } = useAdminTranslations();
  const { selection, setSelection, draggingRef, tableRef } = useSheetTableSelection();
  const { zoom, scrollRef, hoveredRef } = useSheetTableZoom();

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {toolbar}
      <div
        ref={scrollRef}
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
        }}
        className="min-h-0 flex-1 overflow-auto border-t border-[#e2e8f0]"
      >
        <table
          ref={tableRef}
          style={{ zoom }}
          className="w-full select-none border-collapse text-left text-[13px]"
        >
          <thead className="sticky top-0 z-[5] bg-[#f7f9fc] text-[11px] uppercase tracking-[.06em] text-[#52647d] shadow-[inset_0_-1px_0_#d8e2ee]">
            <tr>
              {rowSelection ? (
                <th className="w-10 border-r border-[#e2e8f0] px-2.5 py-1.5 text-center">
                  <SelectionCheckbox
                    checked={rowSelection.isAllSelected}
                    indeterminate={
                      !rowSelection.isAllSelected && rowSelection.selectedIds.size > 0
                    }
                    onChange={rowSelection.onToggleAll}
                    label={rowSelection.selectAllLabel}
                  />
                </th>
              ) : null}
              <th className="w-12 border-r border-[#e2e8f0] px-2.5 py-1.5 text-center font-bold">
                #
              </th>
              {columns.map((col) => {
                const align = ALIGN_CLASS[col.align ?? "left"];
                const weight = WEIGHT_CLASS[col.headerWeight ?? "bold"];
                const isSorted = sortBy === col.key;
                const stickyCls =
                  col.sticky === "left"
                    ? "md:sticky md:left-0 md:z-[1] md:bg-[#f7f9fc] md:shadow-[inset_-1px_0_0_#e2e8f0,inset_0_-1px_0_#d8e2ee]"
                    : col.sticky === "right"
                      ? "sticky right-0 z-10 bg-[#f7f9fc] shadow-[inset_1px_0_0_#e2e8f0,inset_0_-1px_0_#d8e2ee]"
                      : "";
                return (
                  <th
                    key={col.key}
                    style={{ width: col.width, minWidth: col.minWidth }}
                    className={`group whitespace-nowrap border-r border-[#e2e8f0] px-2.5 py-1.5 last:border-r-0 ${align} ${weight} ${stickyCls}`}
                  >
                    <div
                      className={`inline-flex items-center gap-1 ${
                        align === "text-center"
                          ? "justify-center"
                          : align === "text-right"
                            ? "justify-end"
                            : ""
                      }`}
                    >
                      {col.sortable && onSort ? (
                        <button
                          type="button"
                          onClick={() => onSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-[#154a9b]"
                        >
                          {col.title}
                          {isSorted ? (
                            sortOrder === "asc" ? (
                              <ArrowUp size={12} />
                            ) : (
                              <ArrowDown size={12} />
                            )
                          ) : (
                            <ArrowUpDown size={12} className="opacity-40" />
                          )}
                        </button>
                      ) : (
                        <span>{col.title}</span>
                      )}
                      {col.filter ? (
                        <SheetTableFilterButton filter={col.filter} clearLabel={t.clearFilter} />
                      ) : null}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          {isLoading ? (
            <TableSkeleton columns={columns.length + 1 + (rowSelection ? 1 : 0)} />
          ) : (
            <tbody className="divide-y divide-[#e2e8f0]">
              {data.map((row, index) => {
                const id = rowKey(row);
                return (
                  <tr
                    key={id}
                    onDoubleClick={onRowClick ? () => onRowClick(row) : undefined}
                    className="border-b border-[#e2e8f0] even:bg-[#f8fafc] transition-colors hover:bg-[#edf4fc]/70"
                  >
                    {rowSelection ? (
                      <td
                        className="w-10 border-r border-[#e2e8f0] px-2.5 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <SelectionCheckbox
                          checked={rowSelection.selectedIds.has(id)}
                          onChange={() => rowSelection.onToggleRow(id)}
                          label={
                            rowSelection.selectRowLabel ? rowSelection.selectRowLabel(id) : id
                          }
                        />
                      </td>
                    ) : null}
                    <td className="w-12 whitespace-nowrap border-r border-[#e2e8f0] px-2.5 py-1.5 text-center font-mono text-[12px] text-[#66758a]">
                      {pagination ? (pagination.page - 1) * pagination.limit + index + 1 : index + 1}
                    </td>
                    {columns.map((col, colIndex) => {
                      const isCellActive =
                        selection &&
                        index >= Math.min(selection.start.r, selection.end.r) &&
                        index <= Math.max(selection.start.r, selection.end.r) &&
                        colIndex >= Math.min(selection.start.c, selection.end.c) &&
                        colIndex <= Math.max(selection.start.c, selection.end.c);
                      const isAnchor =
                        selection?.start.r === index && selection?.start.c === colIndex;
                      const align = ALIGN_CLASS[col.align ?? "left"];
                      const stickyCls =
                        col.sticky === "left"
                          ? "md:sticky md:left-0 md:z-[1] md:bg-[#f7f9fc] md:shadow-[inset_-1px_0_0_#e2e8f0,inset_0_-1px_0_#e2e8f0]"
                          : col.sticky === "right"
                            ? "sticky right-0 z-[1] bg-white shadow-[inset_1px_0_0_#e2e8f0,inset_0_-1px_0_#e2e8f0]"
                            : "";
                      return (
                        <td
                          key={col.key}
                          data-r={index}
                          data-c={colIndex}
                          onMouseDown={() => {
                            draggingRef.current = true;
                            setSelection({
                              start: { r: index, c: colIndex },
                              end: { r: index, c: colIndex },
                            });
                          }}
                          onMouseEnter={() => {
                            if (draggingRef.current) {
                              setSelection((prev) =>
                                prev ? { ...prev, end: { r: index, c: colIndex } } : null,
                              );
                            }
                          }}
                          style={{ width: col.width, minWidth: col.minWidth }}
                          className={`cursor-cell whitespace-nowrap border-r border-[#e2e8f0] px-2.5 py-1.5 text-[12px] leading-tight last:border-r-0 ${align} ${stickyCls} ${
                            isAnchor
                              ? "ring-2 ring-inset ring-[#154273]"
                              : isCellActive
                                ? "bg-[#dbeafe]/60"
                                : ""
                          }`}
                        >
                          {col.render(row, index)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          )}
        </table>
        {!isLoading && !error && data.length === 0 ? (
          <EmptyTable
            title={emptyTitle ?? t.noData}
            description={emptyDescription ?? t.tryFilter}
          />
        ) : null}
        {error ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff1f2] text-[#b72e3f]">
              <AlertTriangle size={24} />
            </span>
            <p className="max-w-md text-sm font-medium text-[#b72e3f]">{error}</p>
            {onRetry ? (
              <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                {t.retry}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {pagination && onPageChange ? (
        <SheetTablePagination pagination={pagination} onPageChange={onPageChange} />
      ) : null}
    </div>
  );
}
