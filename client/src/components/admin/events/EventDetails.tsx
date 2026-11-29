"use client";

import { CalendarClock, ExternalLink, MapPin, ScanLine, ShieldCheck, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { FacebookImageGallery, extractImagesFromHtml } from "@/components/ui/FacebookImageGallery";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { formatDate, organizerLabel, semesterLabel } from "@/lib/event-form";
import type { ManagedEvent } from "@/types/events";

export function EventDetails({
  event,
  onClose,
}: {
  event: ManagedEvent | null;
  onClose: () => void;
}) {
  const { t, locale } = useAdminTranslations();
  const { can } = useAdminAccess();
  const router = useRouter();
  if (!event) return null;
  const now = Date.now();
  const lifecycle =
    now < new Date(event.timeStart).getTime()
      ? "UPCOMING"
      : now <= new Date(event.timeEnd).getTime()
        ? "ONGOING"
        : "COMPLETED";
  const fields = [
    [t.criterion, event.criteria.title],
    [t.semester, semesterLabel(event.semester, t)],
    [t.timeEnd, formatDate(event.timeEnd, locale)],
    ...(event.deliveryMode === "OFFLINE" && event.registrationStart && event.registrationEnd
      ? [
          [t.registrationStart, formatDate(event.registrationStart, locale)],
          [t.registrationEnd, formatDate(event.registrationEnd, locale)],
        ]
      : []),
    [t.organizer, event.organizer ? organizerLabel(event.organizer) : t.unknownOrganizer],
    [t.maxPoints, String(event.criteria.maxPoints)],
    [t.createdAt, formatDate(event.createdAt, locale)],
    [t.updatedAt, formatDate(event.updatedAt, locale)],
  ];
  const showRegistrations = event.deliveryMode === "OFFLINE" && can("event-registration.manage");
  const showAttendance = can("attendance.read");
  return (
    <OpsDetailDrawer
      open
      onClose={onClose}
      title={t.eventDetails}
      subtitle={event.name}
      footer={
        showRegistrations || showAttendance ? (
          <div className="flex flex-wrap justify-end gap-2">
            {showRegistrations ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => router.push(`/admin/events/${event.id}/registrations`)}
              >
                <Users size={15} />
                {t.registrations}
              </Button>
            ) : null}
            {showAttendance ? (
              <Button
                type="button"
                onClick={() => router.push(`/admin/attendance/${event.id}`)}
              >
                <ScanLine size={15} />
                {t.attendance}
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      <div className="rounded-[20px] bg-[#f4f7fb] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                lifecycle === "ONGOING"
                  ? "border-blue-200 bg-blue-50 text-[#154a9b]"
                  : lifecycle === "UPCOMING"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {t[lifecycle]}
            </span>
            <h3 className="mt-3 break-words text-2xl font-bold text-[#102a50]">{event.name}</h3>
            {event.deliveryMode === "OFFLINE" ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-[#52647d]">
                <MapPin size={17} className="text-[#154a9b]" />
                {event.location || t.locationPending}
              </p>
            ) : event.googleFormUrl ? (
              <a
                href={event.googleFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#154a9b] hover:underline"
              >
                <ExternalLink size={17} />
                {t.openGoogleForm}
              </a>
            ) : (
              <p className="mt-2 text-sm font-semibold text-amber-700">
                {t.googleFormNotConfigured}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white px-4 py-3 text-right shadow-sm">
            <p className="text-2xl font-bold text-[#154a9b]">{event.points}</p>
            <p className="text-xs text-[#66758a]">{t.points}</p>
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-[#e1e8f0] p-4">
          <CalendarClock size={19} className="text-[#154a9b]" />
          <p className="mt-3 text-xs font-semibold text-[#66758a]">{t.timeStart}</p>
          <p className="mt-1 text-sm font-bold text-[#263b58]">
            {formatDate(event.timeStart, locale)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e1e8f0] p-4">
          <Users size={19} className="text-[#154a9b]" />
          <p className="mt-3 text-xs font-semibold text-[#66758a]">{t.registrations}</p>
          <p className="mt-1 text-sm font-bold text-[#263b58]">
            {event.deliveryMode === "ONLINE"
              ? t.notApplicable
              : `${event.registeredCount}/${event.capacity ?? t.unlimited}`}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e1e8f0] p-4">
          <ShieldCheck size={19} className="text-[#154a9b]" />
          <p className="mt-3 text-xs font-semibold text-[#66758a]">{t.checkInMode}</p>
          <p className="mt-1 text-sm font-bold text-[#263b58]">
            {event.deliveryMode === "ONLINE" ? t.notApplicable : t[event.checkInMode]}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e1e8f0] p-4">
          <ShieldCheck size={19} className="text-[#154a9b]" />
          <p className="mt-3 text-xs font-semibold text-[#66758a]">{t.deliveryMode}</p>
          <p className="mt-1 text-sm font-bold text-[#263b58]">{t[event.deliveryMode]}</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-4 rounded-2xl border border-[#e1e8f0] p-5 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#66758a]">
              {label}
            </dt>
            <dd className="mt-2 break-words text-sm text-[#263b58]">{value}</dd>
          </div>
        ))}
      </dl>
      {(() => {
        const { cleanedHtml, images: extractedImages } = extractImagesFromHtml(
          event.description ?? "",
        );
        const allImages = Array.from(new Set([...(event.images ?? []), ...extractedImages]));
        if (!cleanedHtml.trim() && allImages.length === 0) return null;
        return (
          <div className="mt-6 border-t border-[#e6ebf2] pt-5 space-y-4">
            <p className="text-xs font-semibold text-[#66758a]">{t.detailDescription}</p>
            {allImages.length > 0 ? <FacebookImageGallery images={allImages} /> : null}
            {cleanedHtml.trim() ? (
              <div
                className="event-rich-content"
                dangerouslySetInnerHTML={{ __html: cleanedHtml }}
              />
            ) : null}
          </div>
        );
      })()}
    </OpsDetailDrawer>
  );
}
