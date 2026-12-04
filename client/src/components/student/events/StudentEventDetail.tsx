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
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <nav className="flex min-w-0 items-center gap-2 text-sm text-[#66758a]">
        <Link
          href="/events"
          className="inline-flex shrink-0 items-center gap-1.5 font-semibold transition hover:text-[#154a9b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#154a9b]"
        >
          <ArrowLeft size={16} />
          {t.all}
        </Link>
        <span>/</span>
        <span aria-current="page" className="truncate font-medium text-[#263b58]">
          {eventData.name}
        </span>
      </nav>

      <div className="overflow-hidden rounded-[28px] border border-[#d9e3ee] bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-4">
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

            <h1 className="break-words text-2xl font-bold tracking-tight text-[#102a50] md:text-3xl">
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

          <div className="flex shrink-0 flex-col items-stretch gap-3 rounded-2xl bg-[#f8fafc] p-4 sm:flex-row lg:flex-col">
            <div className="rounded-xl bg-white px-5 py-3 text-center shadow-sm">
              <strong className="block text-3xl font-extrabold text-[#154a9b]">
                {eventData.points}
              </strong>
              <span className="text-xs font-semibold text-[#64748b]">{t.points}</span>
            </div>

            <div className="flex flex-col gap-2">
              {online ? (
                state.canOpenGoogleForm && eventData.googleFormUrl ? (
                  <a
                    href={eventData.googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#154a9b] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-16px_rgba(21,74,155,.8)] transition hover:bg-[#103f85] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#154a9b]"
                  >
                    <ExternalLink size={17} />
                    {t.openGoogleForm}
                  </a>
                ) : (
                  <Button disabled className="h-auto min-h-9 whitespace-normal py-2.5">
                    {now < startTime
                      ? t.googleFormNotOpen
                      : now >= endTime
                        ? t.eventEnded
                        : t.googleFormNotConfigured}
                  </Button>
                )
              ) : isRegistered ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#ecfdf5] px-4 py-2.5 text-xs font-bold text-[#047857]">
                    <CheckCircle2 size={16} />
                    {t.registered}
                  </div>
                  <Button
                    variant="danger"
                    disabled={!state.canCancel || state.busy}
                    onClick={state.openCancel}
                    className="h-auto min-h-9 whitespace-normal py-2.5"
                  >
                    {t.cancelRegistration}
                  </Button>
                </div>
              ) : (
                <Button
                  disabled={!state.canRegister || !isRegOpen || isFull || state.busy}
                  loading={state.pendingAction === "register"}
                  onClick={() => void state.register()}
                  className="h-auto min-h-9 whitespace-normal py-2.5"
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

        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
            <CalendarClock size={18} className="text-[#154a9b]" />
            <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.starts}</dt>
            <dd className="mt-1 font-bold text-[#263b58]">
              {formatDate(eventData.timeStart, locale)}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
            <CalendarDays size={18} className="text-[#154a9b]" />
            <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.ends}</dt>
            <dd className="mt-1 font-bold text-[#263b58]">
              {formatDate(eventData.timeEnd, locale)}
            </dd>
          </div>
          {!online ? (
            <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
              <Users size={18} className="text-[#154a9b]" />
              <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.capacity}</dt>
              <dd className="mt-1 font-bold text-[#263b58]">
                {eventData.capacity === null
                  ? t.unlimited
                  : `${eventData.registeredCount}/${eventData.capacity} (${eventData.remainingSlots} ${t.remaining})`}
              </dd>
            </div>
          ) : null}
          <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
            <Building2 size={18} className="text-[#154a9b]" />
            <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.organizer}</dt>
            <dd className="mt-1 font-bold text-[#263b58]">
              {eventData.organizer ? organizerLabel(eventData.organizer) : t.institution}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
            <ShieldCheck size={18} className="text-[#154a9b]" />
            <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.criterion}</dt>
            <dd className="mt-1 font-bold text-[#263b58]">{eventData.criteria.title}</dd>
          </div>
          <div className="rounded-2xl border border-[#e1e8f0] bg-white p-4">
            <CalendarDays size={18} className="text-[#154a9b]" />
            <dt className="mt-3 text-xs font-semibold text-[#718096]">{t.semester}</dt>
            <dd className="mt-1 font-bold text-[#263b58]">
              {eventData.semester.type} · {eventData.semester.year}
            </dd>
          </div>
        </dl>

        {!online && eventData.registrationStart && eventData.registrationEnd ? (
          <div className="mt-6 rounded-2xl border border-[#e1e8f0] bg-[#fbfcfd] p-4">
            <p className="text-xs font-semibold text-[#718096]">{t.registrationTime}</p>
            <p className="mt-2 text-sm font-semibold text-[#263b58]">
              {formatDate(eventData.registrationStart, locale)} –{" "}
              {formatDate(eventData.registrationEnd, locale)}
            </p>
          </div>
        ) : null}

        {cleanedHtml.trim() || allImages.length > 0 ? (
          <div className="mt-8 space-y-6 border-t border-[#e8edf3] pt-6">
            <h2 className="text-lg font-bold text-[#102a50]">{t.eventDetails}</h2>
            {allImages.length > 0 ? <FacebookImageGallery images={allImages} /> : null}
            {cleanedHtml.trim() ? (
              <div
                className="event-rich-content rounded-2xl border border-[#e1e8f0] bg-white p-6"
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
