"use client";

import { useState } from "react";

import { GroupStudentsModal } from "@/components/admin/score-gaps/GroupStudentsModal";
import { ScoreGapGroupCard } from "@/components/admin/score-gaps/ScoreGapGroupCard";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useScoreGapGroups } from "@/hooks/score-gap/useScoreGapGroups";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapFilters, ScoreGapGroup } from "@/types/score-gap";

export function GroupCopyPanel({
  filters,
  titleFor,
}: {
  filters: ScoreGapFilters;
  titleFor: (id: string, fallback: string) => string;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const groups = useScoreGapGroups(filters);
  const [viewing, setViewing] = useState<ScoreGapGroup | null>(null);

  if (groups.error) {
    return (
      <p role="alert" className="m-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {extractServerErrorMessage(groups.error, t.loadError)}
      </p>
    );
  }
  if (!groups.data) return <PageLoadingSkeleton />;

  return (
    <div className="h-full space-y-3 overflow-y-auto p-3">
      {groups.data.data.map((group) => (
        <ScoreGapGroupCard
          key={group.key}
          group={group}
          titleFor={titleFor}
          onViewStudents={() => setViewing(group)}
        />
      ))}
      {!groups.data.data.length ? (
        <p className="p-10 text-center text-sm text-[#66758a]">{t.noUpcomingGroups}</p>
      ) : null}
      <GroupStudentsModal group={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
