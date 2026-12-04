"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useCreateDemandEvent } from "@/hooks/score-gap/useCreateDemandEvent";
import { scoreGapMessages } from "@/i18n";
import type { CriterionDemand } from "@/types/score-gap";

/** The not yet ended events counted for one criterion row. */
export function DemandEventsDrawer({
  row,
  title,
  semesterId,
  onClose,
}: {
  row: CriterionDemand | null;
  title: string;
  semesterId: string;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { can } = useAdminAccess();
  const createEvent = useCreateDemandEvent(semesterId);
  const dateTime = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  });

  return (
    <OpsDetailDrawer
      open={Boolean(row)}
      onClose={onClose}
      title={t.upcomingEvents}
      subtitle={title}
      storageKey="ops.drawer.score-gap-events"
      fullWidthOnMobile
      footer={
        row?.studentsMissing && can("event.create") ? (
          <Button size="sm" onClick={() => createEvent(row)}>
            <Plus size={14} />
            {t.createEvent}
          </Button>
        ) : null
      }
    >
      {row && !row.events.length ? <p className="text-sm text-[#66758a]">{t.noEventYet}</p> : null}
      <ul className="space-y-2">
        {row?.events.map((event) => (
          <li key={event.id}>
            <Link
              href={`/admin/events?event=${event.id}`}
              className="block rounded-xl border border-[#dce4ef] p-3 transition hover:border-[#154a9b] hover:bg-[#f3f7fc]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#102a50]">{event.name}</p>
                <strong className="shrink-0 text-sm text-[#154a9b]">
                  {t.eventPoints.replace("{points}", String(event.points))}
                </strong>
              </div>
              <p className="mt-1 text-xs text-[#66758a]">
                {dateTime.format(new Date(event.timeStart))} · {event.location}
              </p>
              <p className="mt-1 text-xs text-[#66758a]">
                {t.registeredCount.replace("{count}", String(event.registeredCount))} ·{" "}
                {event.capacity === null
                  ? t.unlimitedSlots
                  : t.remainingSlots.replace(
                      "{count}",
                      String(Math.max(0, event.capacity - event.registeredCount)),
                    )}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </OpsDetailDrawer>
  );
}
