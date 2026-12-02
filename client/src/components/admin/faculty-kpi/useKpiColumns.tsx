"use client";

import { KpiResult } from "@/components/admin/faculty-kpi/KpiResult";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { StatusTag } from "@/components/ui/StatusTag";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { facultyKpiMessages } from "@/i18n";
import type { ConductScoreRanking } from "@/types/conduct-score";
import type { FacultyKpiRow } from "@/types/faculty-kpi";

const RANKINGS: ConductScoreRanking[] = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"];

export function useKpiColumns(): ColumnDef<FacultyKpiRow>[] {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  return [
    {
      key: "faculty",
      title: t.faculty,
      minWidth: 220,
      render: (row) => (
        <span className="font-semibold text-[#102a50]">
          {row.facultyCode} — {row.facultyName}
        </span>
      ),
    },
    { key: "total", title: t.totalStudents, align: "center", render: (row) => row.totalStudents },
    { key: "rated", title: t.ratedStudents, align: "center", render: (row) => row.ratedStudents },
    ...RANKINGS.map((ranking): ColumnDef<FacultyKpiRow> => ({
      key: ranking,
      title: rankingLabel(ranking, locale),
      align: "center",
      render: (row) => row.byRanking[ranking],
    })),
    {
      key: "poorPercent",
      title: t.poorPercent,
      render: (row) => <KpiResult percent={row.poorPercent} met={row.meetsPoorTarget} />,
    },
    {
      key: "fairOrAbove",
      title: t.fairOrAbove,
      render: (row) => (
        <KpiResult percent={row.fairOrAbovePercent} met={row.meetsFairOrAboveTarget} />
      ),
    },
    {
      key: "targets",
      title: t.targets,
      render: (row) => (
        <span className="inline-flex items-center gap-2">
          {t.targetsValue
            .replace("{poor}", String(row.targets.maxPoorPercent))
            .replace("{fair}", String(row.targets.minFairOrAbovePercent))}
          <StatusTag tone={row.isOverride ? "info" : "neutral"}>
            {row.isOverride ? t.custom : t.default}
          </StatusTag>
        </span>
      ),
    },
  ];
}
