"use client";

import { useEffect, useRef, useState } from "react";
import { useApi } from "@/hooks/api/useApi";
import type { StudentReportMetadata, StudentReportRow } from "@/hooks/reports/useStudentReport";
import { reportMessages } from "@/i18n/report-messages";
import { createStudentReportCsv } from "@/lib/student-report-export";
import { reportsService } from "@/services/reports";
import type { StudentReportFilter } from "@/types/admin";

export type PrintableStudentReport = {
  metadata: StudentReportMetadata;
  rows: StudentReportRow[];
  locale: "vi" | "en";
  columnKeys: string[];
};

export function useStudentReportExport(
  metadata: StudentReportMetadata | undefined,
  filters: StudentReportFilter,
  locale: "vi" | "en",
) {
  const t = reportMessages[locale];
  const { execute, isLoading, error: exportError } = useApi();
  const inFlight = useRef(false);
  const [printReport, setPrintReport] = useState<PrintableStudentReport | null>(null);

  useEffect(() => {
    if (!printReport) return;
    const clear = () => setPrintReport(null);
    window.addEventListener("afterprint", clear);
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", clear);
    };
  }, [printReport]);

  async function exportReport(mode: "CSV" | "PRINT", columnKeys: string[]) {
    if (!metadata?.semester || inFlight.current || printReport) return;
    inFlight.current = true;
    // Pin the semester and filters for every page, even if the user changes the screen.
    const snapshot = { ...filters, semesterId: filters.semesterId || metadata.semester.id };
    await execute(
      async () => {
        const { data: first } = await reportsService.students(snapshot, 1, 100);
        if (!first.semester) throw new Error(t.exportError);
        const rows = [...first.items];
        for (let page = 2; page <= first.pagination.totalPages; page += 1) {
          const { data } = await reportsService.students(snapshot, page, 100);
          rows.push(...data.items);
        }
        const { items: _items, pagination: _pagination, ...reportMetadata } = first;
        if (mode === "PRINT") {
          setPrintReport({ metadata: reportMetadata, rows, locale, columnKeys });
          return;
        }
        const csv = createStudentReportCsv(rows, columnKeys, t);
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        try {
          const link = document.createElement("a");
          link.href = url;
          link.download = `conduct-report-${first.semester.year}-${first.semester.type}.csv`;
          link.click();
        } finally {
          URL.revokeObjectURL(url);
        }
      },
      { fallbackMessage: t.exportError },
    );
    inFlight.current = false;
  }

  return {
    printReport,
    exportError,
    exportBusy: isLoading || Boolean(printReport),
    downloadCsv: (columnKeys: string[]) => exportReport("CSV", columnKeys),
    printAll: (columnKeys: string[]) => exportReport("PRINT", columnKeys),
  };
}
