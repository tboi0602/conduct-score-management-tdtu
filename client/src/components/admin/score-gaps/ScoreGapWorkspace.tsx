"use client";

import { DemandReport } from "@/components/admin/score-gaps/DemandReport";
import { ScoreGapFilterBar } from "@/components/admin/score-gaps/ScoreGapFilterBar";
import { GroupCopyPanel } from "@/components/admin/score-gaps/GroupCopyPanel";
import { ScoreGapMatrix } from "@/components/admin/score-gaps/ScoreGapMatrix";
import { SemesterNotice } from "@/components/admin/score-gaps/SemesterNotice";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { useCriteriaCatalog } from "@/hooks/score-gap/useCriteriaCatalog";
import { useScoreGapFilters } from "@/hooks/score-gap/useScoreGapFilters";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { scoreGapMessages } from "@/i18n";

export function ScoreGapWorkspace() {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const state = useScoreGapFilters();
  const { criteria, titleFor } = useCriteriaCatalog(state.semesterId);
  const [tab, setTab] = useUrlQueryState("tab", "matrix");
  const tabs = [
    { key: "matrix", label: t.tabMatrix },
    { key: "demand", label: t.tabDemand },
    { key: "groups", label: t.tabGroups },
  ];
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
      <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#dce4ef] bg-white px-3 py-2">
        {tabs.map((item) => (
          <Button
            key={item.key}
            size="sm"
            variant={tab === item.key ? "primary" : "ghost"}
            aria-current={tab === item.key ? "page" : undefined}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </nav>
      <ScoreGapFilterBar state={state} criteria={tab === "demand" ? undefined : criteria} />
      <div className="min-h-0 flex-1 overflow-hidden">{renderTab()}</div>
    </section>
  );
}
