"use client";

import { RANKINGS } from "@/components/admin/score-gaps/rankings";
import { StatCard } from "@/components/admin/score-gaps/StatCard";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { ScoreGapFilterState } from "@/hooks/score-gap/useScoreGapFilters";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapSummary } from "@/types/score-gap";

export function ScoreGapSummaryCards({
  summary,
  state,
}: {
  summary: ScoreGapSummary;
  state: ScoreGapFilterState;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { selected, update } = state;
  const clearQuickFilters = () => {
    update({ ranking: undefined, target: undefined });
    state.setWithin("");
  };
  const toggleWithinReach = () => {
    if (selected.target) {
      clearQuickFilters();
      return;
    }
    update({ ranking: undefined, target: summary.target });
    state.setWithin(String(summary.within));
  };

  return (
    <div className="grid shrink-0 grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2 px-3 py-2">
      <StatCard label={t.totalStudents} value={summary.totalStudents} onClick={clearQuickFilters} />
      <StatCard
        label={t.studentsWithGap}
        value={summary.studentsWithGap}
        active={!selected.ranking && !selected.target}
        onClick={clearQuickFilters}
      />
      <StatCard
        label={t.withinReach
          .replace("{target}", rankingLabel(summary.target, locale))
          .replace("{within}", String(summary.within))}
        value={summary.withinReach}
        active={Boolean(selected.target)}
        onClick={toggleWithinReach}
      />
      {RANKINGS.map((ranking) => (
        <StatCard
          key={ranking}
          label={t.rankingCard.replace("{ranking}", rankingLabel(ranking, locale))}
          value={summary.byRanking[ranking]}
          active={selected.ranking === ranking}
          onClick={() => update({ ranking: selected.ranking === ranking ? undefined : ranking })}
        />
      ))}
    </div>
  );
}
