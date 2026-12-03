"use client";

import { useMemo } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { StudentEventCard } from "@/components/student/events/StudentEventCard";
import { StudentEventFilters } from "@/components/student/events/StudentEventFilters";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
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
      <header className="border-b border-[#dfe7f0] pb-6">
        <div className="flex items-center gap-2.5">
          <span className="h-px w-7 bg-[#154a9b]" />
          <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#154a9b]">
            {t.institution}
          </p>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-[-.035em] text-[#102a50] sm:text-4xl">
          {t.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60728a]">{t.description}</p>
      </header>
      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#dae4ef] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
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
          <div className="min-w-0 sm:w-80">
            <Input
              value={state.term}
              onChange={(event) => state.updateTerm(event.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              prefixIcon={<Search size={17} />}
            />
            {state.term.trim().length > 0 && state.term.trim().length < 3 ? (
              <p role="status" className="mt-1 text-xs text-[#718096]">
                {t.searchHint}
              </p>
            ) : null}
          </div>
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
      {state.tab !== "mine" ? (
        <Button
          variant="secondary"
          onClick={() => state.setFiltersOpen((value) => !value)}
          aria-expanded={state.filtersOpen}
          aria-controls="student-event-filters"
          className="mt-4"
        >
          <SlidersHorizontal size={17} />
          {t.filters}
          {state.activeFilterCount ? (
            <span className="rounded-full bg-[#154a9b] px-2 py-0.5 text-xs text-white">
              {state.activeFilterCount}
            </span>
          ) : null}
          <ChevronDown size={16} className={state.filtersOpen ? "rotate-180" : ""} />
        </Button>
      ) : null}
      {state.tab !== "mine" && state.filtersOpen ? (
        <div id="student-event-filters">
          <StudentEventFilters state={state} />
        </div>
      ) : null}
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
