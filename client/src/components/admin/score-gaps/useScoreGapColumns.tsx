"use client";

import { gapToneClass } from "@/components/admin/score-gaps/gapTone";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapFilters, ScoreGapStudent } from "@/types/score-gap";

/** Matrix columns. The keys `code`, `score` and `missing` match the server sort values. */
export function useScoreGapColumns(
  filters: ScoreGapFilters,
  criteria: Array<{ id: string; title: string }>,
  onView: (row: ScoreGapStudent) => void,
): ColumnDef<ScoreGapStudent>[] {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];

  const columns: ColumnDef<ScoreGapStudent>[] = [
    {
      key: "code",
      title: t.studentCode,
      sortable: true,
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          className="!px-1 !text-[#154a9b]"
          onClick={() => onView(row)}
        >
          {row.student.studentCode}
        </Button>
      ),
    },
    { key: "name", title: t.student, minWidth: 180, render: (row) => row.student.name },
    { key: "class", title: t.class, render: (row) => row.student.class?.code ?? "—" },
    {
      key: "score",
      title: t.totalScore,
      align: "center",
      sortable: true,
      render: (row) => row.totalScore,
    },
    { key: "ranking", title: t.ranking, render: (row) => rankingLabel(row.ranking, locale) },
    {
      key: "missing",
      title: t.totalMissing,
      align: "center",
      sortable: true,
      render: (row) => <span className="font-bold text-[#b72e3f]">{row.totalMissing}</span>,
    },
  ];
  if (filters.target) {
    columns.push({
      key: "pointsToTarget",
      title: t.pointsToTarget,
      align: "center",
      render: (row) => row.pointsToTarget ?? "—",
    });
  }
  criteria.forEach((criterion) => {
    columns.push({
      key: criterion.id,
      title: criterion.title,
      wrapTitle: true,
      align: "center",
      render: (row) => {
        const gap = row.criteria.find((item) => item.criteriaId === criterion.id);
        if (!gap?.missing) return <span className="text-slate-300">—</span>;
        return (
          <span className={`rounded-md px-2 py-0.5 font-bold ${gapToneClass(gap.missing)}`}>
            -{gap.missing}
          </span>
        );
      },
    });
  });
  return columns;
}
