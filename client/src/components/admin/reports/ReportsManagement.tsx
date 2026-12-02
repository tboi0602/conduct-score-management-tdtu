"use client";

import { Download, FileText, Printer, RotateCw } from "lucide-react";
import { StudentReportFilters } from "@/components/admin/reports/StudentReportFilters";
import { StudentReportPrint } from "@/components/admin/reports/StudentReportPrint";
import { studentReportColumns } from "@/components/admin/reports/studentReportColumns";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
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
    <section
      aria-label={t.title}
      className="flex h-full min-h-[60rem] min-w-0 flex-col gap-4 p-3 sm:p-5 md:min-h-0"
    >
      <header className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[.14em] text-[#154a9b]">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-bold text-[#102a50]">{t.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#66758a]">{t.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void state.downloadCsv()} disabled={state.exportDisabled}>
            <Download size={16} />
            {t.downloadCsv}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void state.printAll()}
            disabled={state.exportDisabled}
          >
            <Printer size={16} />
            {t.print}
          </Button>
        </div>
      </header>
      {state.exportError ? (
        <p role="alert" className="shrink-0 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.exportError}
        </p>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#dce4ef] bg-white">
        <div className="flex shrink-0 items-center gap-2 border-b border-[#e6ebf2] px-3 py-2 text-sm font-semibold text-[#263b58]">
          <FileText size={16} className="shrink-0 text-[#154a9b]" />
          <h2 className="min-w-0 flex-1 truncate">
            {t.studentList}
            {metadata?.semester ? ` · ${metadata.semester.year} ${metadata.semester.type}` : ""}
          </h2>
          <IconButton
            label={t.refresh}
            disabled={state.isFetching || state.exportBusy}
            onClick={() => void state.reload()}
          >
            <RotateCw size={15} />
          </IconButton>
        </div>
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
