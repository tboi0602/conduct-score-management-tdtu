"use client";

import { Download } from "lucide-react";

import { DemandBreakdownTable } from "@/components/admin/score-gaps/DemandBreakdownTable";
import { DemandCriteriaTable } from "@/components/admin/score-gaps/DemandCriteriaTable";
import { demandPivotRows } from "@/components/admin/score-gaps/demandPivotRows";
import { DemandDistributionChart } from "@/components/admin/score-gaps/DemandDistributionChart";
import { DemandSection } from "@/components/admin/score-gaps/DemandSection";
import { StatCard } from "@/components/admin/score-gaps/StatCard";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useScoreGapDemand } from "@/hooks/score-gap/useScoreGapDemand";
import { useScoreGapExport } from "@/hooks/score-gap/useScoreGapExport";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapFilters } from "@/types/score-gap";

export function DemandReport({
  filters,
  titleFor,
}: {
  filters: ScoreGapFilters;
  titleFor: (id: string, fallback: string) => string;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { can } = useAdminAccess();
  // The report always covers every criterion.
  const demandFilters = { ...filters, criteriaId: undefined };
  const demand = useScoreGapDemand(demandFilters);
  const { exportReport, isExporting } = useScoreGapExport(demandFilters);

  if (demand.error) {
    return (
      <p role="alert" className="m-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {extractServerErrorMessage(demand.error, t.loadError)}
      </p>
    );
  }
  const data = demand.data?.data;
  if (!data) return <PageLoadingSkeleton />;
  const criteria = data.criteria.map((item) => ({
    id: item.criteriaId,
    title: titleFor(item.criteriaId, item.title),
  }));
  const { faculties, classes } = demandPivotRows(data);

  return (
    <div className="h-full space-y-3 overflow-y-auto p-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="grid grid-cols-2 gap-2">
          <StatCard label={t.totalStudents} value={data.totalStudents} />
          <StatCard label={t.studentsWithGap} value={data.studentsWithGap} />
        </div>
        {can("conduct-score.export") ? (
          <Button loading={isExporting} onClick={() => void exportReport()}>
            <Download size={14} />
            {t.exportExcel}
          </Button>
        ) : null}
      </div>
      <DemandSection title={t.criteriaDemandTitle}>
        <DemandCriteriaTable rows={data.criteria} titleFor={titleFor} />
      </DemandSection>
      <DemandSection title={t.chartTitle}>
        <DemandDistributionChart rows={data.criteria} titleFor={titleFor} />
      </DemandSection>
      <DemandSection title={t.byFacultyTitle}>
        <DemandBreakdownTable ownerTitle={t.faculty} criteria={criteria} rows={faculties} />
      </DemandSection>
      <DemandSection title={t.byClassTitle}>
        <DemandBreakdownTable ownerTitle={t.class} criteria={criteria} rows={classes} />
      </DemandSection>
    </div>
  );
}
