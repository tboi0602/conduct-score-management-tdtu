"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ExternalLink, MapPin } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";
import type { ManagedEvent } from "@/types/events";

export type AttendanceWindow = "NOT_STARTED" | "OPEN" | "ENDED";

export function AttendanceHeader({
  event,
  attendanceWindow,
  actions,
}: {
  event: ManagedEvent;
  attendanceWindow: AttendanceWindow;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const status = {
    NOT_STARTED: { tone: "warning", label: t.upcomingStatus },
    OPEN: { tone: "info", label: t.ongoing },
    ENDED: { tone: "success", label: t.completedStatus },
  } as const;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce4ef] bg-white px-3 py-3 sm:px-4">
      <div className="flex min-w-0 flex-1 basis-72 items-center gap-3">
        <IconButton label={t.backToPrevious} tooltipSide="bottom" onClick={() => router.back()}>
          <ChevronLeft size={17} />
        </IconButton>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words text-lg font-bold text-[#102a50]">{event.name}</h1>
            <StatusTag tone={status[attendanceWindow].tone}>
              {status[attendanceWindow].label}
            </StatusTag>
          </div>
          {event.deliveryMode === "OFFLINE" ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#66758a]">
              <MapPin size={14} />
              {event.location}
            </p>
          ) : event.googleFormUrl ? (
            <a
              href={event.googleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#154a9b] hover:underline"
            >
              <ExternalLink size={14} />
              {t.openGoogleForm}
            </a>
          ) : (
            <p className="mt-0.5 text-xs font-semibold text-amber-700">
              {t.googleFormNotConfigured}
            </p>
          )}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
