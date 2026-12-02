"use client";

import { useState } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { scoreGapMessages } from "@/i18n";
import { formatDate } from "@/lib/event-form";
import { buildEventSlug } from "@/lib/slug";
import type { ScoreGapGroup } from "@/types/score-gap";

/** Event choice and clipboard actions of one group. Nothing is sent or registered. */
export function useGroupCopy(group: ScoreGapGroup, criteriaTitles: string[]) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { showToast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const events = group.events.filter((event) => selectedIds.includes(event.id));
  // Without a chosen event everyone is a candidate; otherwise skip the fully registered ones.
  const students = events.length
    ? group.students.filter((student) =>
        events.some((event) => !student.registeredEventIds.includes(event.id)),
      )
    : group.students;

  const toggle = (id: string) =>
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const copy = async (text: string) => {
    if (!text) {
      // design-ignore-next-line generic-error-toast -- client-only notice, no server call
      showToast(t.nothingToCopy, "error");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } catch {
      // design-ignore-next-line generic-error-toast -- clipboard failure, no server call
      showToast(t.copyFailed, "error");
    }
  };

  const message = () => {
    const lines = events.map((event) =>
      t.mailEventLine
        .replace("{name}", event.name)
        .replace("{time}", formatDate(event.timeStart, locale))
        .replace("{location}", event.location)
        .replace(
          "{link}",
          `${window.location.origin}/events/${buildEventSlug(event.name, event.id)}`,
        ),
    );
    return t.mailTemplate
      .replace("{criteria}", criteriaTitles.join(", "))
      .replace("{events}", lines.join("\n"));
  };

  return {
    selectedIds,
    toggle,
    copyCodes: () => copy(students.map((student) => student.studentCode).join("\n")),
    copyEmails: () => copy(students.map((student) => student.email).join("; ")),
    copyContent: () => copy(message()),
  };
}
