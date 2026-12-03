"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { scoreGapMessages } from "@/i18n";
import { formatDate } from "@/lib/event-form";
import { buildEventSlug } from "@/lib/slug";
import type { ScoreGapGroup } from "@/types/score-gap";

/** Clipboard actions of one event group. Nothing is sent or registered. */
export function useGroupCopy(group: ScoreGapGroup, criterionTitle: string) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { showToast } = useToast();
  // Only students not registered yet need an invitation.
  const students = group.students.filter((student) => !student.registered);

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
    const { event } = group;
    const line = t.mailEventLine
      .replace("{name}", event.name)
      .replace("{time}", formatDate(event.timeStart, locale))
      .replace("{location}", event.location)
      .replace(
        "{link}",
        `${window.location.origin}/events/${buildEventSlug(event.name, event.id)}`,
      );
    return t.mailTemplate.replace("{criteria}", criterionTitle).replace("{events}", line);
  };

  return {
    copyCodes: () => copy(students.map((student) => student.studentCode).join("\n")),
    copyEmails: () => copy(students.map((student) => student.email).join("; ")),
    copyContent: () => copy(message()),
  };
}
