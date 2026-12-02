"use client";

import Link from "next/link";

import { CriterionProgress } from "@/components/admin/score-gaps/CriterionProgress";
import { nextRanking } from "@/components/admin/score-gaps/rankings";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { usePointsToNextRanking } from "@/hooks/score-gap/usePointsToNextRanking";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapStudent } from "@/types/score-gap";

export function ScoreGapStudentDrawer({
  row,
  semesterId,
  criteria,
  onClose,
}: {
  row: ScoreGapStudent | null;
  semesterId: string;
  criteria: Array<{ id: string; title: string }>;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const target = row ? nextRanking(row.ranking) : undefined;
  const points = usePointsToNextRanking(row, semesterId, target);
  const titles = new Map(criteria.map((item) => [item.id, item.title]));

  return (
    <OpsDetailDrawer
      open={Boolean(row)}
      onClose={onClose}
      title={row?.student.name ?? ""}
      subtitle={row ? `${row.student.studentCode} · ${row.student.class?.code ?? "—"}` : ""}
      storageKey="ops.drawer.score-gap"
      fullWidthOnMobile
    >
      {row ? (
        <div className="space-y-4">
          <p className="text-sm text-[#263b58]">
            {t.totalScore}: <strong>{row.totalScore}</strong> · {rankingLabel(row.ranking, locale)}
          </p>
          {!target ? <p className="text-sm text-green-700">{t.highestRanking}</p> : null}
          {target && typeof points === "number" ? (
            <p className="rounded-lg bg-blue-50 p-3 text-sm font-semibold text-[#154a9b]">
              {t.needPoints
                .replace("{points}", String(points))
                .replace("{ranking}", rankingLabel(target, locale))}
            </p>
          ) : null}
          <h3 className="text-sm font-bold text-[#102a50]">{t.progress}</h3>
          {row.criteria.map((item) => (
            <CriterionProgress
              key={item.criteriaId}
              title={titles.get(item.criteriaId) ?? item.criteriaId}
              gap={item}
            />
          ))}
          <Link
            href={`/admin/conduct-scores/${row.student.id}?semesterId=${semesterId}`}
            className="inline-block text-sm font-semibold text-[#154a9b] hover:underline"
          >
            {t.viewDetail}
          </Link>
        </div>
      ) : null}
    </OpsDetailDrawer>
  );
}
