"use client";

import { useId, useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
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

const directions = ["ALL", "CHECK_IN", "CHECK_OUT"] as const;

export function AttendanceResults({
  state,
  twoWay,
}: {
  state: ReturnType<typeof useAttendanceWorkspace>;
  twoWay: boolean;
}) {
  const { locale, t: admin } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const searchHintId = useId();
  const searchLength = state.searchTerm.trim().length;
  const showSearchHint = searchLength > 0 && searchLength < 3;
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
    [locale, t],
  );
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.attendanceResults",
  );
  const { requests } = state;
  const directionLabels = { ALL: t.all, CHECK_IN: t.checkIn, CHECK_OUT: t.checkOut };

  return (
    <section
      aria-label={t.result}
      className="h-[min(70dvh,52rem)] min-h-80 min-w-0 overflow-hidden rounded-[22px] border border-[#d9e3ee]"
    >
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
            {twoWay ? (
              <div className="flex flex-wrap gap-1 px-3 pt-2">
                {directions.map((direction) => (
                  <Button
                    key={direction}
                    size="sm"
                    variant={state.listDirection === direction ? "primary" : "ghost"}
                    aria-pressed={state.listDirection === direction}
                    onClick={() => state.setListDirection(direction === "ALL" ? "" : direction)}
                  >
                    {directionLabels[direction]}
                  </Button>
                ))}
              </div>
            ) : null}
            <SheetToolbar
              filters={
                <div className="w-full min-w-0 max-w-72">
                  <Input
                    type="search"
                    aria-label={t.search}
                    aria-describedby={showSearchHint ? searchHintId : undefined}
                    placeholder={t.search}
                    prefixIcon={<Search size={14} />}
                    value={state.searchTerm}
                    onChange={(input) => state.setSearchTerm(input.target.value)}
                  />
                </div>
              }
              columns={allColumns}
              hiddenColumnKeys={hiddenKeys}
              onToggleColumn={toggleColumn}
            />
            {showSearchHint ? (
              <p
                id={searchHintId}
                role="status"
                className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]"
              >
                {admin.searchHint}
              </p>
            ) : null}
          </>
        }
      />
    </section>
  );
}
