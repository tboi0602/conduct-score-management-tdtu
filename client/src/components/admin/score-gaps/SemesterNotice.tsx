"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import type { SemesterIssue } from "@/hooks/shared/useSemesterSelection";
import { conductScoreMessages } from "@/i18n";

export function SemesterNotice({ issue }: { issue: NonNullable<SemesterIssue> }) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  let message: string = issue.count ? t.selectSemester : t.noSemesters;
  if (issue.error) message = extractServerErrorMessage(issue.error, t.loadError);
  return (
    <p role={issue.error ? "alert" : "status"} className="p-6 text-center text-sm text-[#52647d]">
      {message}
    </p>
  );
}
