"use client";

import { Download, Printer } from "lucide-react";
import { StudentReportFilters } from "@/components/admin/reports/StudentReportFilters";
import { StudentReportPrint } from "@/components/admin/reports/StudentReportPrint";
import { studentReportColumns } from "@/components/admin/reports/studentReportColumns";
import { Button } from "@/components/ui/Button";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useStudentReport } from "@/hooks/reports/useStudentReport";
import { useColumns } from "@/hooks/ui/useColumns";

export function ReportsManagement() {
  const state = useStudentReport();
  const { t, filters, metadata } = state;
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    studentReportColumns(t, state.showFaculty),
    "sheet.columns.studentReports",
  );
  const activeFilters = [
    ...(state.showFaculty && filters.facultyId
      ? [
          {
            key: "faculty",
            label:
              metadata?.options.faculties?.find((item) => item.id === filters.facultyId)?.name ??
              t.faculty,
          },
        ]
      : []),
    ...(filters.majorId
      ? [
          {
            key: "major",
            label:
              metadata?.options.majors.find((item) => item.id === filters.majorId)?.name ?? t.major,
          },
        ]
      : []),
    ...(filters.classId
      ? [
          {
            key: "class",
            label:
              metadata?.options.classes.find((item) => item.id === filters.classId)?.code ??
              t.class,
          },
        ]
      : []),
    ...(filters.ranking
      ? [
          {
            key: "ranking",
            label: t.ranks[filters.ranking as keyof typeof t.ranks] ?? t.rankingLabel,
          },
        ]
      : []),
  ];
  if (!state.canRead) {
    return (
      <p role="alert" className="p-6 text-sm text-[#52647d]">
        {t.accessDenied}
      </p>
    );
  }
  return (
    <section aria-label={t.title} className="flex h-full min-h-[60rem] min-w-0 flex-col md:min-h-0">
      {state.exportError ? (
        <p role="alert" className="shrink-0 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.exportError}
        </p>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <div className="min-h-0 flex-1 overflow-hidden">
          <SheetTable
            columns={visibleColumns}
            data={state.items}
            rowKey={(row) => row.id}
            isLoading={state.isLoading || state.isFetching}
            error={state.error}
            onRetry={() => void state.reload()}
            emptyTitle={
              metadata && !metadata.semester
                ? metadata.options.semesters.length
                  ? t.selectSemester
                  : t.noSemesters
                : t.noData
            }
            emptyDescription={t.description}
            ordinalLabel={t.ordinal}
            pagination={state.pagination}
            onPageChange={state.setPage}
            toolbar={
              <>
                <SheetToolbar
                  search={state.search}
                  onSearchChange={state.setSearch}
                  searchPlaceholder={t.search}
                  compactSearch
                  filters={<StudentReportFilters state={state} />}
                  activeFilters={activeFilters}
                  onClearFilters={state.clearFilters}
                  columns={allColumns}
                  hiddenColumnKeys={hiddenKeys}
                  onToggleColumn={toggleColumn}
                  collapsibleFiltersOnMobile
                  actions={
                    <div className="flex max-w-[calc(100vw-5.5rem)] flex-wrap items-center justify-end gap-2 md:max-w-none">
                      <Button
                        onClick={() =>
                          void state.downloadCsv(visibleColumns.map((column) => column.key))
                        }
                        disabled={state.exportDisabled}
                      >
                        <Download size={16} />
                        {t.downloadCsv}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          void state.printAll(visibleColumns.map((column) => column.key))
                        }
                        disabled={state.exportDisabled}
                      >
                        <Printer size={16} />
                        {t.print}
                      </Button>
                    </div>
                  }
                />
                {state.searchHint ? (
                  <p role="status" className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">
                    {t.searchHint}
                  </p>
                ) : null}
              </>
            }
          />
        </div>
      </div>
      <StudentReportPrint report={state.printReport} />
    </section>
  );
}
