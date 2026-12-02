"use client";

import { ConductScoreRankingTag } from "@/components/admin/conduct-scores/ConductScoreRankingTag";
import { ConductScoreEntriesTable } from "@/components/conduct-scores/ConductScoreEntriesTable";
import { romanNumeral } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { StatusTag } from "@/components/ui/StatusTag";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { conductScoreMessages, criteriaTitleMessages } from "@/i18n";
import type { ConductScoreDetail } from "@/types/conduct-score";

/** Dense report for the side panel: the panel is the only frame. */
export function ConductScorePanelReport({ data }: { data: ConductScoreDetail }) {
  const { locale } = useLanguage();
  const { t: admin } = useAdminTranslations();
  const t = conductScoreMessages[locale];
  const { student, score, criteriaCatalog } = data;
  const isFinal = score?.status === "FINAL";
  const totals = new Map(
    score?.criteriaTotals.map((item) => [item.criteria.id, item.cappedScore]) ?? [],
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#e2e8f0] pb-3 text-sm">
        <p className="font-mono text-xl font-bold tabular-nums text-[#102a50]">
          {score?.totalScore ?? 0}
          <span className="text-xs font-semibold text-[#718096]">/100</span>
        </p>
        <ConductScoreRankingTag ranking={score?.ranking} />
        <StatusTag tone={isFinal ? "success" : "info"}>{isFinal ? t.final : t.draft}</StatusTag>
        <span className="ml-auto text-xs text-[#68788d]">
          {student.class?.name ?? "—"}
          {score?.semester ? ` · ${admin[score.semester.type]} · ${score.semester.year}` : ""}
        </span>
      </div>
      <div className="space-y-4 pt-3">
        {criteriaCatalog.map((criteria, index) => {
          const entries =
            score?.entries.filter((entry) => entry.criteria?.id === criteria.id) ?? [];
          const title =
            criteriaTitleMessages[criteria.id as keyof typeof criteriaTitleMessages]?.[locale] ??
            criteria.title;
          return (
            <section key={criteria.id} aria-label={title}>
              <h3 className="text-[13px] font-bold leading-5 text-[#087da5]">
                {romanNumeral(index)}. {title}{" "}
                <span className="whitespace-nowrap text-xs text-[#e55345]">
                  ({t.maximum} {criteria.maxPoints} {t.points.toLowerCase()})
                </span>
              </h3>
              <p className="mb-1.5 font-mono text-xs font-bold tabular-nums text-[#154a9b]">
                {totals.get(criteria.id) ?? 0}/{criteria.maxPoints}
              </p>
              <ConductScoreEntriesTable entries={entries} dense />
            </section>
          );
        })}
      </div>
    </div>
  );
}
