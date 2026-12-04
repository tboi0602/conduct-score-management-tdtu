"use client";

import { useMemo } from "react";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { StatusTag } from "@/components/ui/StatusTag";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import type { useAttendanceWorkspace } from "@/hooks/attendance/useAttendanceWorkspace";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { attendanceMessages } from "@/i18n/attendance-messages";
import { formatDate } from "@/lib/event-form";
import type { AttendanceRequest } from "@/types/attendance";

export function AttendanceResults({
  state,
  twoWay,
}: {
  state: ReturnType<typeof useAttendanceWorkspace>;
  twoWay: boolean;
}) {
  const { locale, t: admin } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const searchLength = state.searchTerm.trim().length;
  const showSearchHint = searchLength > 0 && searchLength < 3;
  const { listDirection, setListDirection } = state;
  const directionFilter = listDirection === "ALL" ? "" : listDirection;
  const definitions = useMemo<ColumnDef<AttendanceRequest>[]>(
    () => [
      {
        key: "student",
        title: t.student,
        minWidth: 175,
        render: (item) => (
          <div className="whitespace-normal break-words">
            <p className="font-semibold">{item.student.user.name}</p>
            <p className="text-xs text-slate-500">{item.student.studentCode}</p>
          </div>
        ),
      },
      {
        key: "direction",
        title: t.direction,
        filter: twoWay
          ? {
              value: directionFilter,
              options: [
                { value: "CHECK_IN", label: t.checkIn },
                { value: "CHECK_OUT", label: t.checkOut },
              ],
              onChange: setListDirection,
            }
          : undefined,
        render: (item) => (item.direction === "CHECK_IN" ? t.checkIn : t.checkOut),
      },
      { key: "source", title: t.source, render: (item) => t[item.source] },
      {
        key: "status",
        title: t.result,
        render: (item) => {
          const attendance = { ATTENDED: t.attended, LATE: t.late, ABSENT: t.absent };
          const labels = { ACCEPTED: t.accepted, REJECTED: t.rejected, PENDING: t.pending };
          const tones = { ACCEPTED: "success", REJECTED: "danger", PENDING: "warning" } as const;
          const label = item.isRegistrationOnly
            ? item.attendanceRecord
              ? attendance[item.attendanceRecord.status]
              : t.notScanned
            : labels[item.status];
          return <StatusTag tone={tones[item.status]}>{label}</StatusTag>;
        },
      },
      {
        key: "time",
        title: t.time,
        render: (item) => formatDate(item.createdAt, locale),
      },
    ],
    [directionFilter, locale, setListDirection, t, twoWay],
  );
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.attendanceResults",
  );
  const { requests } = state;

  return (
    <section aria-label={t.result} className="h-full min-w-0 overflow-hidden">
      <SheetTable
        columns={visibleColumns}
        data={requests.items}
        rowKey={(item) => item.id}
        ordinalLabel={t.sequenceNumber}
        isLoading={requests.isLoading}
        error={
          requests.requestError
            ? extractServerErrorMessage(requests.requestError, admin.loadError)
            : null
        }
        onRetry={() => void requests.reload()}
        pagination={requests.pagination}
        onPageChange={requests.setPage}
        toolbar={
          <>
            <SheetToolbar
              collapsibleFiltersOnMobile
              search={state.searchTerm}
              onSearchChange={state.setSearchTerm}
              searchPlaceholder={t.search}
              activeFilters={
                directionFilter
                  ? [
                      {
                        key: "direction",
                        label: `${t.direction}: ${directionFilter === "CHECK_IN" ? t.checkIn : t.checkOut}`,
                      },
                    ]
                  : []
              }
              onClearFilters={() => {
                state.setSearchTerm("");
                setListDirection("");
              }}
              columns={allColumns}
              hiddenColumnKeys={hiddenKeys}
              onToggleColumn={toggleColumn}
            />
            {showSearchHint ? (
              <p role="status" className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">
                {admin.searchHint}
              </p>
            ) : null}
          </>
        }
      />
    </section>
  );
}
