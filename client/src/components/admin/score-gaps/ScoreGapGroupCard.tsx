"use client";

import { Copy, Users } from "lucide-react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { StatusTag } from "@/components/ui/StatusTag";
import { useGroupCopy } from "@/hooks/score-gap/useGroupCopy";
import { scoreGapMessages } from "@/i18n";
import { formatDate } from "@/lib/event-form";
import type { ScoreGapGroup } from "@/types/score-gap";

export function ScoreGapGroupCard({
  group,
  titleFor,
  onViewStudents,
}: {
  group: ScoreGapGroup;
  titleFor: (id: string, fallback: string) => string;
  onViewStudents: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { event } = group;
  const criterionTitle = titleFor(group.criterion.id, group.criterion.title);
  const copy = useGroupCopy(group, criterionTitle);
  let registration = t.noRegistration;
  if (event.requiresRegistration) {
    registration = event.registrationOpen ? t.registrationOpen : t.registrationClosed;
  }
  const copyActions = [
    { label: t.copyCodes, run: copy.copyCodes },
    { label: t.copyEmails, run: copy.copyEmails },
    { label: t.copyContent, run: copy.copyContent },
  ];

  return (
    <article className="rounded-xl border border-[#dce4ef] bg-white p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#102a50]">{event.name}</h3>
          <p className="text-xs text-[#66758a]">
            {[
              formatDate(event.timeStart, locale),
              event.location,
              t.eventPoints.replace("{points}", String(event.points)),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-1 text-xs text-[#52647d]">{criterionTitle}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={onViewStudents}>
          <Users size={14} />
          {t.viewStudents}
        </Button>
      </header>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <StatusTag tone="warning">
          {t.groupStudents.replace("{count}", String(group.studentCount))}
        </StatusTag>
        <StatusTag tone="success">
          {t.registeredCount.replace(
            "{count}",
            String(group.studentCount - group.pendingStudentCount),
          )}
        </StatusTag>
        <StatusTag tone="info">
          {t.pending.replace("{count}", String(group.pendingStudentCount))}
        </StatusTag>
        <StatusTag>
          {event.remainingSlots === null
            ? t.unlimitedSlots
            : t.remainingSlots.replace("{count}", String(event.remainingSlots))}
        </StatusTag>
        {group.shortfall > 0 ? (
          <StatusTag tone="danger">
            {t.shortfall.replace("{count}", String(group.shortfall))}
          </StatusTag>
        ) : null}
        <StatusTag tone={event.registrationOpen ? "success" : "neutral"}>{registration}</StatusTag>
      </div>
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <p className="text-xs text-[#66758a]">{t.copyHint}</p>
        <div className="flex flex-wrap gap-2">
          {copyActions.map((action) => (
            <Button
              key={action.label}
              size="sm"
              variant="secondary"
              onClick={() => void action.run()}
            >
              <Copy size={14} />
              {action.label}
            </Button>
          ))}
        </div>
      </footer>
    </article>
  );
}
