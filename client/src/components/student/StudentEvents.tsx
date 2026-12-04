"use client";

import { useMemo } from "react";
import { StudentEventCard } from "@/components/student/events/StudentEventCard";
import { StudentEventSearchDialog } from "@/components/student/events/StudentEventSearchDialog";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { SheetTablePagination } from "@/components/ui/sheet-table/SheetTablePagination";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { studentEventViews, useStudentEvents } from "@/hooks/events/useStudentEvents";
import { useLifecycleClock } from "@/hooks/shared/useLifecycleClock";

export function StudentEvents() {
  const state = useStudentEvents();
  const { t, list } = state;
  const boundaries = useMemo(
    () =>
      state.items.flatMap(({ event }) => [
        new Date(event.timeStart).getTime(),
        new Date(event.timeEnd).getTime(),
      ]),
    [state.items],
  );
  const now = useLifecycleClock(boundaries);
  if (state.access.isLoading) return <PageLoadingSkeleton />;
  if (state.access.error)
    return (
      <div role="alert" className="space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        <p>{extractServerErrorMessage(state.access.error, t.loadError)}</p>
        <Button variant="secondary" onClick={() => void state.access.retry()}>
          {t.retry}
        </Button>
      </div>
    );
  if (!state.canRead)
    return (
      <p role="alert" className="rounded-xl border bg-white p-5 text-sm text-[#52647d]">
        {t.eventsAccessDenied}
      </p>
    );
  const viewLabels = {
    "": t.viewAll,
    UPCOMING: t.viewUpcoming,
    ATTENDED: t.viewAttended,
    ABSENT: t.viewAbsent,
    CANCELLED: t.viewCancelled,
  };
  return (
    <section className="mx-auto max-w-7xl">
      <h1 className="sr-only">{t.title}</h1>
      <div className="flex flex-col gap-3 rounded-xl border border-[#dae4ef] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid min-w-0 grid-cols-3 gap-1 rounded-lg bg-[#f1f5f9] p-1 sm:flex sm:flex-wrap">
          {(["all", "recommended", "mine"] as const).map((value) => (
            <Button
              key={value}
              variant={state.tab === value ? "secondary" : "ghost"}
              aria-pressed={state.tab === value}
              disabled={value === "mine" && !state.canReadMine}
              onClick={() => state.selectTab(value)}
              className="min-w-0 max-sm:h-auto max-sm:min-h-14 max-sm:px-2 max-sm:py-2 max-sm:leading-5 sm:flex-none"
            >
              <span className="min-w-0 break-words">
                {value === "all" ? t.all : value === "recommended" ? t.recommended : t.mine}
              </span>
            </Button>
          ))}
        </div>
        {state.tab !== "mine" ? (
          <StudentEventSearchDialog state={state} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {studentEventViews.map((value) => (
              <Button
                key={value || "all"}
                variant={state.view === value ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={state.view === value}
                onClick={() => state.selectView(value)}
              >
                {viewLabels[value]}
              </Button>
            ))}
          </div>
        )}
      </div>
      {!state.enabled ? (
        <p role="alert" className="mt-5 rounded-xl border bg-white p-4 text-sm text-[#52647d]">
          {t.myEventsAccessDenied}
        </p>
      ) : list.isLoading ? (
        <div className="mt-6">
          <PageLoadingSkeleton />
        </div>
      ) : state.listError ? (
        <div role="alert" className="mt-5 space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>{state.listError}</p>
          <Button variant="secondary" disabled={list.isFetching} onClick={() => void list.reload()}>
            {t.retry}
          </Button>
        </div>
      ) : state.items.length === 0 ? (
        <p
          role="status"
          className="mt-8 rounded-xl border border-dashed border-[#cad5e5] bg-white p-10 text-center text-[#66758a]"
        >
          {t.noEvents}
        </p>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {state.items.map(({ event, participation }) => (
            <StudentEventCard
              key={event.id}
              event={event}
              participation={participation}
              now={now}
              state={state}
            />
          ))}
        </div>
      )}
      {state.actionError && !state.cancelling ? (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.actionError}
        </p>
      ) : null}
      {state.enabled && !list.isLoading && list.pagination.totalPages > 1 ? (
        <div className="mt-6 overflow-hidden rounded-xl border border-[#dce4ef]">
          <SheetTablePagination
            pagination={list.pagination}
            onPageChange={list.setPage}
            disabled={list.isFetching}
          />
        </div>
      ) : null}
      <ConfirmDialog
        open={Boolean(state.cancelling)}
        onClose={state.closeCancel}
        onConfirm={state.confirmCancel}
        title={t.cancelRegistration}
        subject={state.cancelling?.name ?? ""}
        description={t.confirmCancel}
        pending={state.busy}
        error={state.actionError}
        confirmLabel={t.confirm}
        cancelLabel={t.close}
        pendingLabel={t.processing}
      />
    </section>
  );
}
