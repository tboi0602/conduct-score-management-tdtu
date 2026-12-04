"use client";

import { Download } from "lucide-react";

import { DemandBreakdownTable } from "@/components/admin/score-gaps/DemandBreakdownTable";
import { DemandCriteriaTable } from "@/components/admin/score-gaps/DemandCriteriaTable";
import { pivotDemand } from "@/components/admin/score-gaps/demandPivot";
import { DemandEventsDrawer } from "@/components/admin/score-gaps/DemandEventsDrawer";
import { DemandSection } from "@/components/admin/score-gaps/DemandSection";
import { ScoreGapStudentList } from "@/components/admin/score-gaps/ScoreGapStudentList";
import { DemandSummaryTiles } from "@/components/admin/score-gaps/DemandSummaryTiles";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useScoreGapDemand } from "@/hooks/score-gap/useScoreGapDemand";
import { useScoreGapExport } from "@/hooks/score-gap/useScoreGapExport";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapFilters } from "@/types/score-gap";

const NO_FACULTY = "none";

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
  // The open panel and the student list are kept in the URL so they can be shared and reloaded.
  const [viewingId, setViewingId] = useUrlQueryState("criterion");
  /** "all", "faculty:<id>", "faculty:none" or "class:<id>"; empty shows the plan. */
  const [view, setView] = useUrlQueryState("view");
  // A faculty-scoped user has a single faculty, so their breakdown is by class.
  const byClass = !can("event.manage-any-unit");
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
  const viewing = data.criteria.find((item) => item.criteriaId === viewingId) ?? null;
  const criteria = data.criteria.map((item) => ({
    id: item.criteriaId,
    title: titleFor(item.criteriaId, item.title),
  }));
  const breakdown = byClass
    ? pivotDemand(data.byClass, (row) => ({ id: row.classId, label: row.classCode }))
    : pivotDemand(data.byFaculty, (row) => ({
        id: row.facultyId ?? NO_FACULTY,
        label: row.facultyName ?? t.noFaculty,
      }));
  const openBreakdown = (row: { id: string }) => {
    setViewingId("");
    setView(`${byClass ? "class" : "faculty"}:${row.id}`);
  };

  if (view) {
    const [kind, id] = view.split(":");
    return (
      <ScoreGapStudentList
        key={view}
        title={breakdown.find((row) => row.id === id)?.label ?? t.studentsWithGap}
        filters={{
          ...demandFilters,
          facultyId: kind === "faculty" && id !== NO_FACULTY ? id : filters.facultyId,
          noFaculty: (kind === "faculty" && id === NO_FACULTY) || undefined,
          classId: kind === "class" ? id : filters.classId,
        }}
        criteria={criteria}
        onBack={() => setView("")}
      />
    );
  }

  return (
    <div className="relative flex h-full min-h-0 overflow-hidden">
      <div className="min-w-0 flex-1 overflow-hidden bg-[#f7f9fc]">
        <div className="h-full space-y-3 overflow-y-auto p-3">
          <DemandSummaryTiles
            data={data}
            onViewStudents={() => {
              setViewingId("");
              setView("all");
            }}
          />
          <DemandSection
            title={t.criteriaDemandTitle}
            hint={t.criteriaDemandHint}
            action={
              can("conduct-score.export") ? (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={isExporting}
                  onClick={() => void exportReport()}
                >
                  <Download size={14} />
                  {t.exportExcel}
                </Button>
              ) : null
            }
          >
            <DemandCriteriaTable
              rows={data.criteria}
              semesterId={filters.semesterId}
              titleFor={titleFor}
              viewingId={viewingId}
              onView={(row) => setViewingId(row.criteriaId)}
            />
          </DemandSection>
          <DemandSection
            title={byClass ? t.byClassTitle : t.byFacultyTitle}
            hint={byClass ? t.byClassHint : t.byFacultyHint}
          >
            <DemandBreakdownTable
              ownerTitle={byClass ? t.class : t.faculty}
              criteria={criteria}
              rows={breakdown}
              onOpen={openBreakdown}
            />
          </DemandSection>
        </div>
      </div>
      <DemandEventsDrawer
        row={viewing}
        title={viewing ? titleFor(viewing.criteriaId, viewing.title) : ""}
        semesterId={filters.semesterId}
        onClose={() => setViewingId("")}
      />
    </div>
  );
}
