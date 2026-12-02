"use client";

import { useSearchParams } from "next/navigation";

import { DemandReport } from "@/components/admin/score-gaps/DemandReport";
import { ScoreGapFilterBar } from "@/components/admin/score-gaps/ScoreGapFilterBar";
import { GroupCopyPanel } from "@/components/admin/score-gaps/GroupCopyPanel";
import { ScoreGapMatrix } from "@/components/admin/score-gaps/ScoreGapMatrix";
import { SemesterNotice } from "@/components/admin/score-gaps/SemesterNotice";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useCriteriaCatalog } from "@/hooks/score-gap/useCriteriaCatalog";
import { useScoreGapFilters } from "@/hooks/score-gap/useScoreGapFilters";
import { scoreGapMessages } from "@/i18n";

export function ScoreGapWorkspace() {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const state = useScoreGapFilters();
  const { criteria, titleFor } = useCriteriaCatalog(state.semesterId);
  // The sidebar switches views through this query parameter.
  const tab = useSearchParams().get("tab") ?? "matrix";
  const renderTab = () => {
    if (state.semesterIssue) {
      return <SemesterNotice issue={state.semesterIssue} />;
    }
    if (tab === "demand") {
      return <DemandReport filters={state.filters} titleFor={titleFor} />;
    }
    if (tab === "groups") {
      return <GroupCopyPanel filters={state.filters} titleFor={titleFor} />;
    }
    return <ScoreGapMatrix state={state} criteria={criteria} />;
  };

  return (
    <section aria-label={t.title} className="absolute inset-0 flex min-h-0 min-w-0 flex-col">
      <ScoreGapFilterBar state={state} criteria={tab === "demand" ? undefined : criteria} />
      <div className="min-h-0 flex-1 overflow-hidden">{renderTab()}</div>
    </section>
  );
}
