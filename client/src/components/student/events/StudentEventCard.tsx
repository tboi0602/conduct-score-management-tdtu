"use client";
import Link from "next/link";
import { CalendarDays, ExternalLink, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EventCardGallery } from "@/components/ui/EventCardGallery";
import type { useStudentEvents } from "@/hooks/events/useStudentEvents";
import { formatDate, organizerFacultyName, organizerLabel } from "@/lib/event-form";
import { buildEventSlug } from "@/lib/slug";
import type { PublicEvent } from "@/types/events";

export function StudentEventCard({
  event,
  participation,
  now,
  state,
}: {
  event: PublicEvent;
  participation?: string;
  now: number;
  state: ReturnType<typeof useStudentEvents>;
}) {
  const { locale, t } = state;
  const online = event.deliveryMode === "ONLINE";
  const eventStarted = now >= new Date(event.timeStart).getTime();
  const eventEnded = now >= new Date(event.timeEnd).getTime();
  const pending = Boolean(
    !online && event.registrationStart && now < new Date(event.registrationStart).getTime(),
  );
  const full = event.remainingSlots === 0;
  const lifecycle =
    now < new Date(event.timeStart).getTime()
      ? t.upcoming
      : now < new Date(event.timeEnd).getTime()
        ? t.ongoing
        : t.completed;
  return (
    <article className="group relative flex min-h-72 flex-col overflow-hidden rounded-[24px] border border-[#d9e3ee] bg-white p-5 shadow-[0_20px_48px_-38px_rgba(16,42,80,.65)] transition duration-200 hover:-translate-y-1 hover:border-[#bfd0e3] hover:shadow-[0_26px_55px_-36px_rgba(16,42,80,.6)]">
      <span className="absolute inset-x-0 top-0 h-1 bg-[#154a9b] opacity-85" />
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-[#edf4fc] px-2.5 py-1 text-xs font-bold text-[#154a9b]">
            {event.points} {t.points}
          </span>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
              now < new Date(event.timeStart).getTime()
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : now < new Date(event.timeEnd).getTime()
                  ? "border-blue-200 bg-blue-50 text-[#154a9b]"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {lifecycle}
          </span>
          <span className="rounded-lg bg-[#f1f5f9] px-2.5 py-1 text-xs font-bold text-[#52647d]">
            {t[event.deliveryMode]}
          </span>
        </div>
        <span className="text-xs font-semibold text-[#66758a]">
          {participation === "ATTENDED"
            ? t.attended
            : participation === "ABSENT"
              ? t.absent
              : participation === "CANCELLED"
                ? t.cancelled
                : online
                  ? event.attendanceConfirmed
                    ? t.onlineAttendanceConfirmed
                    : !eventStarted
                      ? t.googleFormNotOpen
                      : eventEnded
                        ? t.eventEnded
                        : event.googleFormUrl
                          ? t.openGoogleForm
                          : t.googleFormNotConfigured
                  : event.registrationStatus === "REGISTERED"
                    ? t.registered
                    : pending
                      ? t.registrationPending
                      : event.registrationOpen
                        ? t.registrationOpen
                        : t.registrationClosed}
        </span>
      </div>
      <EventCardGallery images={event.images} />
      <Link href={`/events/${buildEventSlug(event.name, event.id)}`} className="mt-3.5 block">
        <h2 className="line-clamp-2 text-xl font-bold leading-7 tracking-[-.02em] text-[#102a50] transition group-hover:text-[#154a9b]">
          {event.name}
        </h2>
      </Link>
      <div className="mt-2 space-y-1 text-xs">
        <p className="font-semibold text-[#154a9b]">
          {event.organizer ? organizerLabel(event.organizer) : t.institution}
        </p>
        {organizerFacultyName(event.organizer) ? (
          <p className="text-[#66758a]">
            <span className="font-medium text-[#4a5568]">{t.faculty}:</span>{" "}
            {organizerFacultyName(event.organizer)}
          </p>
        ) : null}
      </div>
      {event.descriptionPreview ? (
        <p className="mt-2.5 line-clamp-3 text-sm leading-6 text-[#66758a]">
          {event.descriptionPreview}
        </p>
      ) : null}
      {!online ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-[#52647d]">
          <MapPin size={16} className="mt-0.5 shrink-0 text-[#154a9b]" />
          <span className="line-clamp-2">{event.location || t.locationPending}</span>
        </p>
      ) : null}
      <p className="mt-4 flex items-center gap-2 text-sm text-[#52647d]">
        <CalendarDays size={16} /> {t.starts}: {formatDate(event.timeStart, locale)}
      </p>
      <p className="mt-2 flex items-center gap-2 text-sm text-[#52647d]">
        <CalendarDays size={16} /> {t.ends}: {formatDate(event.timeEnd, locale)}
      </p>
      {!online ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-[#52647d]">
          <Users size={16} />{" "}
          {event.capacity === null ? t.unlimited : `${event.remainingSlots} ${t.remaining}`}
        </p>
      ) : null}
      <div className="mt-auto flex items-stretch gap-2 pt-5">
        <Link
          href={`/events/${buildEventSlug(event.name, event.id)}`}
          className="flex min-w-0 flex-1 items-center justify-center rounded-xl border border-[#c8d5e5] px-3 py-2.5 text-center text-sm font-semibold text-[#52647d] transition hover:border-[#9fb6d2] hover:bg-[#f5f8fc] active:scale-[.98]"
        >
          {t.details}
        </Link>
        {online ? (
          eventStarted && !eventEnded && event.googleFormUrl ? (
            <a
              href={event.googleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-0 flex-1 items-center justify-center rounded-xl bg-[#154a9b] px-3 py-2.5 text-center text-sm font-bold text-white shadow-[0_10px_24px_-16px_rgba(21,74,155,.8)] transition hover:bg-[#103f85] active:scale-[.98]"
            >
              <span className="inline-flex items-center gap-2">
                <ExternalLink size={16} />
                {t.openGoogleForm}
              </span>
            </a>
          ) : (
            <Button
              type="button"
              disabled
              className="h-auto min-h-9 min-w-0 flex-1 whitespace-normal py-2"
            >
              {!eventStarted
                ? t.googleFormNotOpen
                : eventEnded
                  ? t.eventEnded
                  : t.googleFormNotConfigured}
            </Button>
          )
        ) : event.registrationStatus === "REGISTERED" ? (
          <Button
            type="button"
            disabled={
              !state.canCancel ||
              state.busy ||
              !event.registrationEnd ||
              now > new Date(event.registrationEnd).getTime()
            }
            onClick={() => state.openCancel(event)}
            variant="danger"
            className="h-auto min-h-9 min-w-0 flex-1 whitespace-normal py-2"
          >
            {t.cancelRegistration}
          </Button>
        ) : (
          <Button
            type="button"
            disabled={!state.canRegister || !event.registrationOpen || full || state.busy}
            loading={state.pendingEventId === event.id && state.pendingAction === "register"}
            onClick={() => void state.register(event.id)}
            className="h-auto min-h-9 min-w-0 flex-1 whitespace-normal py-2"
          >
            {full
              ? t.full
              : pending
                ? t.registrationPending
                : !event.registrationOpen
                  ? t.registrationClosed
                  : t.register}
          </Button>
        )}
      </div>
    </article>
  );
}
