"use client";

import { type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyTable, TableSkeleton } from "@/components/admin/TableState";
import { Input } from "@/components/ui/Input";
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
                  <Input
                    type="checkbox"
                    checked={rowSelection.isAllSelected}
                    onChange={rowSelection.onToggleAll}
                    aria-label={rowSelection.selectAllLabel}
                    className="h-4 w-4 rounded border-[#cdd9e7] px-0 accent-[#154a9b]"
                  />
                </th>
              ) : null}
              {columns.map((col) => {
                const align = ALIGN_CLASS[col.align ?? "left"];
                const weight = WEIGHT_CLASS[col.headerWeight ?? "bold"];
                const isSorted = sortBy === col.key;
                const stickyCls =
                  col.sticky === "left"
                    ? "sticky left-0 z-[1] bg-[#f7f9fc]"
                    : col.sticky === "right"
                      ? "sticky right-0 z-10 bg-[#f7f9fc]"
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
            <TableSkeleton columns={columns.length} />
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
                      <td className="w-10 border-r border-[#e2e8f0] px-2.5 py-1.5 text-center">
                        <Input
                          type="checkbox"
                          checked={rowSelection.selectedIds.has(id)}
                          onChange={() => rowSelection.onToggleRow(id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={
                            rowSelection.selectRowLabel ? rowSelection.selectRowLabel(id) : id
                          }
                          className="h-4 w-4 rounded border-[#cdd9e7] px-0 accent-[#154a9b]"
                        />
                      </td>
                    ) : null}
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
                          ? "sticky left-0 z-[1] bg-[#f7f9fc]"
                          : col.sticky === "right"
                            ? "sticky right-0 z-[1] bg-white"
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
        {error ? <p className="p-4 text-sm text-[#b72e3f]">{error}</p> : null}
      </div>
      {pagination && onPageChange ? (
        <SheetTablePagination pagination={pagination} onPageChange={onPageChange} />
      ) : null}
    </div>
  );
}
