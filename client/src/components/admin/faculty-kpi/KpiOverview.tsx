"use client";

import { KpiResult } from "@/components/admin/faculty-kpi/KpiResult";
import { StatCard } from "@/components/admin/score-gaps/StatCard";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { facultyKpiMessages } from "@/i18n";
import type { FacultyKpi } from "@/types/faculty-kpi";

export function KpiOverview({ data }: { data: FacultyKpi }) {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  const { overall, defaultTargets } = data;
  return (
    <div className="grid gap-2 px-3 py-2 sm:grid-cols-3">
      <StatCard
        label={t.ratedStudents}
        value={`${overall.ratedStudents}/${overall.totalStudents}`}
      />
      <StatCard
        label={t.poorPercent}
        value={<KpiResult percent={overall.poorPercent} met={overall.meetsPoorTarget} />}
        footer={t.atMost.replace("{value}", String(defaultTargets.maxPoorPercent))}
      />
      <StatCard
        label={t.fairOrAbove}
        value={
          <KpiResult percent={overall.fairOrAbovePercent} met={overall.meetsFairOrAboveTarget} />
        }
        footer={t.atLeast.replace("{value}", String(defaultTargets.minFairOrAbovePercent))}
      />
    </div>
  );
}
