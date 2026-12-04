"use client";

import Link from "next/link";
import { Bell, BellRing, CheckCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SheetTablePagination } from "@/components/ui/sheet-table/SheetTablePagination";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { useStudentNotifications } from "@/hooks/notifications/useStudentNotifications";
import { buildEventSlug } from "@/lib/slug";

export function StudentNotificationsPage() {
  const state = useStudentNotifications();
  const { t, locale, list } = state;
  if (state.access.isLoading || (state.canRead && list.isLoading)) return <PageLoadingSkeleton />;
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
        {t.accessDenied}
      </p>
    );
  const items = list.items;
  return (
    <section className="mx-auto max-w-5xl">
      <header className="flex flex-col gap-4 border-b border-[#dfe7f0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#154a9b]">
            <BellRing size={17} /> {t.studentPortal}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-[-.035em] text-[#102a50] sm:text-4xl">
            {t.title}
          </h1>
          <p className="mt-2 text-sm text-[#60728a]">{t.description}</p>
        </div>
        {state.unread > 0 ? (
          <Button
            variant="secondary"
            onClick={() => void state.markAllRead()}
            disabled={state.busy || list.isFetching || Boolean(state.listError)}
            loading={state.busy && state.pendingId === null}
            className="h-auto min-h-11 whitespace-normal py-2.5"
          >
            <CheckCheck size={17} /> {t.markAll}
          </Button>
        ) : null}
      </header>
      {state.listError ? (
        <div role="alert" className="mt-6 space-y-3 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          <p>{state.listError}</p>
          <Button variant="secondary" disabled={list.isFetching} onClick={() => void list.reload()}>
            {t.retry}
          </Button>
        </div>
      ) : null}
      {state.actionError ? (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.actionError}
        </p>
      ) : null}
      {!state.listError && !items.length ? (
        <div className="mt-7 rounded-[24px] border border-dashed border-[#c9d6e5] bg-white p-12 text-center">
          <Bell size={30} className="mx-auto text-[#9aabc0]" />
          <p className="mt-3 text-sm font-semibold text-[#66758a]">{t.empty}</p>
        </div>
      ) : null}
      <div className="mt-7 space-y-3">
        {!state.listError &&
          items.map((item) => {
            const unread = !item.readAt;
            const eventMovedOnline = item.type === "EVENT_MOVED_ONLINE";
            const warningBody =
              item.title === "CONDUCT_SCORE_WARNING_MIDPOINT"
                ? t.conductScoreMidpointWarningBody
                : item.title === "CONDUCT_SCORE_WARNING_FINAL_WINDOW"
                  ? t.conductScoreFinalWarningBody
                  : t.conductScoreWarningBody;
            return (
              <article
                key={item.id}
                className={`rounded-[22px] border p-5 transition ${unread ? "border-[#b8cee8] bg-[#f3f8fe] shadow-[0_16px_35px_-30px_rgba(21,74,155,.65)]" : "border-[#dfe6ee] bg-white"}`}
              >
                <div className="flex gap-4">
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${unread ? "bg-[#154a9b] text-white" : "bg-[#eef2f6] text-[#60728a]"}`}
                  >
                    <Bell size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="break-words font-bold text-[#102a50]">
                        {item.type === "CONDUCT_SCORE_WARNING"
                          ? t.conductScoreWarning
                          : eventMovedOnline
                            ? t.eventMovedOnline
                            : item.type === "APPEAL_APPROVED"
                              ? t.approved
                              : t.rejected}
                      </h2>
                      <time
                        dateTime={item.createdAt}
                        className="text-xs tabular-nums text-[#718096]"
                      >
                        {new Date(item.createdAt).toLocaleString(locale)}
                      </time>
                    </div>
                    <p className="mt-2 break-words text-sm leading-6 text-[#52647d]">
                      {item.type === "CONDUCT_SCORE_WARNING"
                        ? warningBody.replace("{threshold}", item.message || "80")
                        : null}
                      {eventMovedOnline
                        ? t.eventMovedOnlineBody.replace("{eventName}", item.title)
                        : null}
                      {item.type !== "CONDUCT_SCORE_WARNING" && !eventMovedOnline ? (
                        <>
                          {t.event}: <strong>{item.title}</strong>
                          {item.message ? ` · ${item.message}` : ""}
                        </>
                      ) : null}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      {unread ? (
                        <Button
                          variant="ghost"
                          onClick={() => void state.markRead(item)}
                          disabled={state.busy || list.isFetching}
                          loading={state.busy && state.pendingId === item.id}
                          className="h-auto min-h-11 whitespace-normal py-2"
                        >
                          {t.markRead}
                        </Button>
                      ) : null}
                      {item.type === "CONDUCT_SCORE_WARNING" ? (
                        <Link
                          href="/conduct-scores"
                          className="inline-flex items-center gap-1 text-sm font-bold text-[#154a9b]"
                        >
                          <ExternalLink size={14} /> {t.viewConductScore}
                        </Link>
                      ) : eventMovedOnline && item.entityId ? (
                        <Link
                          href={`/events/${buildEventSlug(item.title, item.entityId)}`}
                          className="inline-flex items-center gap-1 text-sm font-bold text-[#154a9b]"
                        >
                          <ExternalLink size={14} /> {t.viewEvent}
                        </Link>
                      ) : item.entityId ? (
                        <Link
                          href="/appeals"
                          className="inline-flex items-center gap-1 text-sm font-bold text-[#154a9b]"
                        >
                          <ExternalLink size={14} /> {t.viewAppeal}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
      </div>
      {!state.listError && list.pagination.totalPages > 1 ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#dce4ef] bg-white">
          <SheetTablePagination
            pagination={list.pagination}
            onPageChange={list.setPage}
            disabled={list.isFetching || state.busy}
          />
        </div>
      ) : null}
    </section>
  );
}
