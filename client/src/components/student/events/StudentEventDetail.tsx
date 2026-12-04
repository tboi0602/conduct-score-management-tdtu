"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { StudentEventInfo } from "@/components/student/events/StudentEventInfo";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FacebookImageGallery, extractImagesFromHtml } from "@/components/ui/FacebookImageGallery";
import { useStudentEventDetail } from "@/hooks/events/useStudentEventDetail";
import { formatDate, organizerLabel } from "@/lib/event-form";

export function StudentEventDetail({ slug }: { slug: string }) {
  const state = useStudentEventDetail(slug);
  const {
    t,
    locale,
    eventData,
    now,
    startTime,
    endTime,
    online,
    isRegistered,
    isPendingReg,
    isFull,
    isRegOpen,
  } = state;
  const { cleanedHtml, allImages } = useMemo(() => {
    const content = extractImagesFromHtml(eventData?.description ?? "");
    return {
      cleanedHtml: content.cleanedHtml,
      allImages: Array.from(new Set([...(eventData?.images ?? []), ...content.images])),
    };
  }, [eventData?.description, eventData?.images]);

  if (state.isLoading) return <PageLoadingSkeleton />;
  if (!state.canRead && !state.error) {
    return (
      <p role="alert" className="rounded-xl border bg-white p-5 text-sm text-[#52647d]">
        {t.eventsAccessDenied}
      </p>
    );
  }
  if (state.error || !eventData) {
    return (
      <div className="mx-auto max-w-4xl py-10">
        <div
          role="alert"
          className="space-y-4 rounded-2xl border border-[#fee2e2] bg-[#fff5f5] p-6 text-center"
        >
          <p className="text-sm font-semibold text-[#b42332]">{state.error ?? t.detailLoadError}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="secondary"
              onClick={() => void state.retry()}
              disabled={state.isFetching}
            >
              {t.retry}
            </Button>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-[#154a9b] hover:bg-[#edf4fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#154a9b]"
            >
              <ArrowLeft size={16} />
              {t.backToEvents}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lifecycle = now < startTime ? t.upcoming : now < endTime ? t.ongoing : t.completed;
  const lifecycleBadgeStyle =
    now < startTime
      ? "border border-amber-200 bg-amber-50 text-amber-700"
      : now < endTime
        ? "border border-blue-200 bg-blue-50 text-[#154a9b]"
        : "border border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div className="mx-auto max-w-6xl space-y-3 pb-6">
      <nav className="flex min-w-0 items-center gap-2 text-sm text-[#66758a]">
        <Link
          href="/events"
          className="inline-flex shrink-0 items-center gap-1.5 font-semibold transition hover:text-[#154a9b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#154a9b]"
        >
          <ArrowLeft size={16} />
          {t.eventList}
        </Link>
        <span>/</span>
        <span aria-current="page" className="truncate font-medium text-[#263b58]">
          {eventData.name}
        </span>
      </nav>

      <div className="overflow-hidden rounded-xl border border-[#d9e3ee] bg-white p-4 shadow-sm md:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#edf4fc] px-3 py-1 text-xs font-bold text-[#154a9b]">
                {eventData.points} {t.points}
              </span>
              <span className={`rounded-lg px-3 py-1 text-xs font-bold ${lifecycleBadgeStyle}`}>
                {lifecycle}
              </span>
              <span className="rounded-lg bg-[#f1f5f9] px-3 py-1 text-xs font-bold text-[#52647d]">
                {t[eventData.deliveryMode]}
              </span>
              {!online ? (
                <span className="rounded-lg bg-[#f1f5f9] px-3 py-1 text-xs font-bold text-[#52647d]">
                  {eventData.checkInMode === "ONE_WAY" ? t.oneWay : t.twoWay}
                </span>
              ) : null}
            </div>

            <h1 className="break-words text-xl font-bold tracking-tight text-[#102a50] md:text-2xl">
              {eventData.name}
            </h1>

            {!online ? (
              <p className="flex items-center gap-2 text-sm text-[#52647d]">
                <MapPin size={18} className="shrink-0 text-[#154a9b]" />
                <span>{eventData.location || t.locationPending}</span>
              </p>
            ) : (
              <p className="max-w-2xl text-sm leading-6 text-[#52647d]">
                {t.onlineParticipationNote}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-stretch lg:min-w-44">
            <div className="flex flex-col gap-2">
              {online ? (
                state.canOpenGoogleForm && eventData.googleFormUrl ? (
                  <a
                    href={eventData.googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#154a9b] px-6 py-2 text-sm font-bold text-white shadow-[0_10px_24px_-16px_rgba(21,74,155,.8)] transition hover:bg-[#103f85] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#154a9b]"
                  >
                    <ExternalLink size={17} />
                    {t.openGoogleForm}
                  </a>
                ) : (
                  <Button disabled className="h-auto whitespace-normal px-6 py-2 font-bold">
                    {now < startTime
                      ? t.googleFormNotOpen
                      : now >= endTime
                        ? t.eventEnded
                        : t.googleFormNotConfigured}
                  </Button>
                )
              ) : isRegistered ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[#ecfdf5] px-4 py-2 text-xs font-bold text-[#047857]">
                    <CheckCircle2 size={16} />
                    {t.registered}
                  </div>
                  <Button
                    variant="danger"
                    disabled={!state.canCancel || state.busy}
                    onClick={state.openCancel}
                    className="h-auto whitespace-normal px-6 py-2 font-bold"
                  >
                    {t.cancelRegistration}
                  </Button>
                </div>
              ) : (
                <Button
                  disabled={!state.canRegister || !isRegOpen || isFull || state.busy}
                  loading={state.pendingAction === "register"}
                  onClick={() => void state.register()}
                  className="h-auto whitespace-normal px-6 py-2 font-bold"
                >
                  {isFull
                    ? t.full
                    : isPendingReg
                      ? t.registrationPending
                      : !isRegOpen
                        ? t.registrationClosed
                        : t.register}
                </Button>
              )}
            </div>
          </div>
        </div>

        <dl className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <StudentEventInfo icon={CalendarClock} label={t.starts}>
            {formatDate(eventData.timeStart, locale)}
          </StudentEventInfo>
          <StudentEventInfo icon={CalendarDays} label={t.ends}>
            {formatDate(eventData.timeEnd, locale)}
          </StudentEventInfo>
          {!online ? (
            <StudentEventInfo icon={Users} label={t.capacity}>
              {eventData.capacity === null
                ? t.unlimited
                : `${eventData.registeredCount}/${eventData.capacity} (${eventData.remainingSlots} ${t.remaining})`}
            </StudentEventInfo>
          ) : null}
          <StudentEventInfo icon={Building2} label={t.organizer}>
            {eventData.organizer ? organizerLabel(eventData.organizer) : t.institution}
          </StudentEventInfo>
          <StudentEventInfo icon={ShieldCheck} label={t.criterion}>
            {eventData.criteria.title}
          </StudentEventInfo>
          <StudentEventInfo icon={CalendarDays} label={t.semester}>
            {eventData.semester.type} · {eventData.semester.year}
          </StudentEventInfo>
          {!online && eventData.registrationStart && eventData.registrationEnd ? (
            <StudentEventInfo icon={CalendarClock} label={t.registrationTime}>
              {formatDate(eventData.registrationStart, locale)} –{" "}
              {formatDate(eventData.registrationEnd, locale)}
            </StudentEventInfo>
          ) : null}
        </dl>

        {cleanedHtml.trim() || allImages.length > 0 ? (
          <div className="mt-5 space-y-4 border-t border-[#e8edf3] pt-4">
            <h2 className="text-base font-bold text-[#102a50]">{t.eventDetails}</h2>
            {allImages.length > 0 ? <FacebookImageGallery images={allImages} /> : null}
            {cleanedHtml.trim() ? (
              <div
                className="event-rich-content rounded-lg border border-[#e1e8f0] bg-white p-4"
                dangerouslySetInnerHTML={{ __html: cleanedHtml }}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {!state.cancelling && state.actionError ? (
        <p role="alert" className="rounded-lg bg-[#fff1f2] p-3 text-sm text-[#b72e3f]">
          {state.actionError}
        </p>
      ) : null}

      <ConfirmDialog
        open={!online && Boolean(state.cancelling)}
        onClose={state.closeCancel}
        onConfirm={state.confirmCancel}
        title={t.cancelRegistration}
        subject={eventData.name}
        description={t.confirmCancel}
        pending={state.busy}
        error={state.actionError}
        confirmLabel={t.confirm}
        cancelLabel={t.close}
        pendingLabel={t.processing}
        confirmDisabled={!state.canCancel}
      />
    </div>
  );
}
