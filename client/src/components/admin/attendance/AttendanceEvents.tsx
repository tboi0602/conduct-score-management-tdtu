"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAttendanceEvents } from "@/hooks/attendance/useAttendanceEvents";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { attendanceMessages } from "@/i18n/attendance-messages";
import { formatDate } from "@/lib/event-form";
import type { ManagedEvent } from "@/types/events";

const searchHintId = "attendance-event-search-hint";

export function AttendanceEvents() {
  const router = useRouter();
  const { locale, t } = useAdminTranslations();
  const copy = attendanceMessages[locale];
  const list = useAttendanceEvents();
  const searchLength = list.search.trim().length;
  const showSearchHint = searchLength > 0 && searchLength < 3;

  const definitions = useMemo<ColumnDef<ManagedEvent>[]>(
    () => [
      {
        key: "name",
        title: t.eventName,
        minWidth: 220,
        render: (event) => (
          <span className="block max-w-80 whitespace-normal break-words font-semibold">
            {event.name}
          </span>
        ),
      },
      {
        key: "timeStart",
        title: t.startDate,
        render: (event) => formatDate(event.timeStart, locale),
      },
      {
        key: "deliveryMode",
        title: t.deliveryMode,
        render: (event) => t[event.deliveryMode],
      },
      {
        key: "location",
        title: t.location,
        minWidth: 140,
        render: (event) => (
          <span className="block max-w-64 whitespace-normal break-words">
            {event.location || "—"}
          </span>
        ),
      },
      {
        key: "registrations",
        title: t.registrations,
        align: "center",
        render: (event) => {
          if (event.deliveryMode === "ONLINE") return "—";
          return event.capacity === null
            ? event.registeredCount
            : `${event.registeredCount}/${event.capacity}`;
        },
      },
      {
        key: "actions",
        title: t.actions,
        align: "right",
        sticky: "right",
        render: (event) => (
          <IconButton
            label={`${copy.manage} · ${event.name}`}
            tone="brand"
            onClick={(click) => {
              click.stopPropagation();
              router.push(`/admin/attendance/${event.id}`);
            }}
          >
            <ArrowUpRight size={16} />
          </IconButton>
        ),
      },
    ],
    [copy.manage, locale, router, t],
  );
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.attendanceEvents",
  );

  return (
    <section aria-label={copy.title} className="h-full min-w-0 overflow-hidden">
      <SheetTable
        columns={visibleColumns}
        data={list.items}
        rowKey={(event) => event.id}
        isLoading={list.isLoading || list.isFetching}
        error={list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null}
        emptyTitle={searchLength >= 3 ? copy.noMatchingOngoing : copy.noOngoing}
        emptyDescription={searchLength >= 3 ? t.tryFilter : copy.ongoingListHint}
        pagination={list.pagination}
        onPageChange={list.setPage}
        onRetry={() => void list.reload()}
        toolbar={
          <>
            <SheetToolbar
              columns={allColumns}
              hiddenColumnKeys={hiddenKeys}
              onToggleColumn={toggleColumn}
              filters={
                <div className="w-full min-w-0 max-w-72">
                  <Input
                    type="search"
                    aria-label={t.eventSearch}
                    aria-describedby={showSearchHint ? searchHintId : undefined}
                    placeholder={t.eventSearch}
                    prefixIcon={<Search size={14} />}
                    maxLength={100}
                    value={list.search}
                    onChange={(event) => list.setSearch(event.target.value)}
                  />
                </div>
              }
            />
            {showSearchHint ? (
              <p id={searchHintId} className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">
                {t.searchHint}
              </p>
            ) : null}
          </>
        }
      />
    </section>
  );
}
