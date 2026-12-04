"use client";

import { type ReactNode } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { SelectionCheckbox } from "@/components/admin/SelectionCheckbox";
import { EmptyTable, TableSkeleton } from "@/components/admin/TableState";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { sheetCellClass, sheetRowClass } from "@/components/ui/sheet-table/cellStyles";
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
  isRowSelectable?: (id: string) => boolean;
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
  /** Key of the row currently open in a detail panel; the whole row is highlighted. */
  activeRowId?: string | null;
  rowSelection?: SheetTableSelection;
  emptyTitle?: string;
  emptyDescription?: string;
  ordinalLabel?: string;
  autoHeight?: boolean;
  /** Fit the initial table zoom to a mobile viewport; manual zoom remains available. */
  fitOnMobile?: boolean;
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
  activeRowId,
  rowSelection,
  emptyTitle,
  emptyDescription,
  ordinalLabel = "#",
  autoHeight = false,
  fitOnMobile = false,
  toolbar,
}: SheetTableProps<T>) {
  const { t } = useAdminTranslations();
  const { selection, setSelection, draggingRef, tableRef } = useSheetTableSelection();
  const { zoom, scrollRef, hoveredRef } = useSheetTableZoom(fitOnMobile);

  return (
    <div className={`flex w-full flex-col bg-white ${autoHeight ? "h-auto" : "h-full"}`}>
      {toolbar}
      <div
        ref={scrollRef}
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
        }}
        className={`overflow-auto border-t border-slate-200/80 ${autoHeight ? "flex-none" : "min-h-0 flex-1"}`}
      >
        <table
          ref={tableRef}
          style={{ zoom }}
          className="w-full select-none border-separate border-spacing-0 text-left text-[13px]"
        >
          <thead className="sticky top-0 z-[5] bg-white text-[12px] text-slate-700 shadow-[0_1px_0_0_#cbd5e1]">
            <tr>
              {rowSelection ? (
                <th className="w-10 px-3 py-3 text-center">
                  <SelectionCheckbox
                    checked={rowSelection.isAllSelected}
                    indeterminate={!rowSelection.isAllSelected && rowSelection.selectedIds.size > 0}
                    onChange={rowSelection.onToggleAll}
                    label={rowSelection.selectAllLabel}
                  />
                </th>
              ) : null}
              <th className="w-12 px-3 py-3 text-center font-bold text-slate-700">
                {ordinalLabel}
              </th>
              {columns.map((col) => {
                const align = ALIGN_CLASS[col.align ?? "left"];
                const weight = WEIGHT_CLASS[col.headerWeight ?? "bold"];
                const isSorted = sortBy === col.key;
                const stickyCls =
                  col.sticky === "left"
                    ? "md:sticky md:left-0 md:z-[1] md:bg-white md:shadow-[3px_0_5px_-4px_rgba(15,23,42,0.12)]"
                    : col.sticky === "right"
                      ? "sticky right-0 z-10 bg-white shadow-[-3px_0_5px_-4px_rgba(15,23,42,0.12)]"
                      : "";
                return (
                  <th
                    key={col.key}
                    style={{ width: col.width, minWidth: col.minWidth }}
                    className={`group whitespace-nowrap px-3 py-3 ${align} ${weight} ${stickyCls}`}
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
                          className="inline-flex items-center gap-1 hover:text-slate-900"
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
                      ) : col.wrapTitle ? (
                        <Tooltip label={col.title} side="bottom">
                          <span className="line-clamp-2 w-36 whitespace-normal">{col.title}</span>
                        </Tooltip>
                      ) : (
                        <span>{col.title}</span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          {isLoading ? (
            <TableSkeleton columns={columns.length + 1 + (rowSelection ? 1 : 0)} />
          ) : (
            <tbody>
              {data.map((row, index) => {
                const id = rowKey(row);
                const isRowActive = activeRowId === id;
                return (
                  <tr
                    key={id}
                    onDoubleClick={
                      onRowClick
                        ? (event) => {
                            // A double click on a row control must not also open the row.
                            const target = event.target as HTMLElement;
                            if (!target.closest("button, a, input, label")) onRowClick(row);
                          }
                        : undefined
                    }
                    aria-current={isRowActive ? "true" : undefined}
                    className={`group/row transition-colors [&>td]:border-b [&>td]:border-slate-100 ${sheetRowClass(isRowActive)}`}
                  >
                    {rowSelection ? (
                      <td
                        className={`w-10 px-3 py-2.5 text-center ${sheetCellClass({ isRowActive })}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {rowSelection.isRowSelectable?.(id) !== false ? (
                          <SelectionCheckbox
                            checked={rowSelection.selectedIds.has(id)}
                            onChange={() => rowSelection.onToggleRow(id)}
                            label={
                              rowSelection.selectRowLabel ? rowSelection.selectRowLabel(id) : id
                            }
                          />
                        ) : null}
                      </td>
                    ) : null}
                    <td
                      className={`w-12 whitespace-nowrap px-3 py-2.5 text-center text-[12px] tabular-nums ${
                        isRowActive ? "font-bold text-[#154a9b]" : "text-slate-400"
                      } ${sheetCellClass({ isRowActive })}`}
                    >
                      {pagination
                        ? (pagination.page - 1) * pagination.limit + index + 1
                        : index + 1}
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
                      const stateClass = sheetCellClass({
                        sticky: col.sticky,
                        isSelected: Boolean(isCellActive),
                        isAnchor,
                        isRowActive,
                      });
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
                          className={`cursor-cell whitespace-nowrap px-3 py-2.5 text-[13px] leading-snug text-slate-700 ${align} ${stateClass}`}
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
