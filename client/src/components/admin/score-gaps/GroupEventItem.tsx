"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { StatusTag } from "@/components/ui/StatusTag";
import { scoreGapMessages } from "@/i18n";
import { formatDate } from "@/lib/event-form";
import type { ScoreGapGroupEvent } from "@/types/score-gap";

export function GroupEventItem({
  event,
  selected,
  onToggle,
}: {
  event: ScoreGapGroupEvent;
  selected: boolean;
  onToggle: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  let registration = t.noRegistration;
  if (event.requiresRegistration) {
    registration = event.registrationOpen ? t.registrationOpen : t.registrationClosed;
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <label className="flex min-w-0 cursor-pointer items-start gap-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={t.selectEvent.replace("{name}", event.name)}
          className="mt-1 h-4 w-4 accent-[#154a9b]"
        />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-[#102a50]">{event.name}</span>
          <span className="block text-xs text-[#66758a]">
            {formatDate(event.timeStart, locale)} · {event.location} ·{" "}
            {t.eventPoints.replace("{points}", String(event.points))}
          </span>
        </span>
      </label>
      <div className="flex flex-wrap gap-1.5">
        <StatusTag tone={event.registrationOpen ? "success" : "neutral"}>{registration}</StatusTag>
        <StatusTag tone="info">
          {t.pending.replace("{count}", String(event.pendingStudentCount))}
        </StatusTag>
        <StatusTag>
          {event.remainingSlots === null
            ? t.unlimitedSlots
            : t.remainingSlots.replace("{count}", String(event.remainingSlots))}
        </StatusTag>
        {event.shortfall > 0 ? (
          <StatusTag tone="danger">
            {t.shortfall.replace("{count}", String(event.shortfall))}
          </StatusTag>
        ) : null}
      </div>
    </li>
  );
}
