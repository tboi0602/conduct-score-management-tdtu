"use client";

import { createPortal } from "react-dom";
import { studentReportColumns } from "@/components/admin/reports/studentReportColumns";
import { SheetTable } from "@/components/ui/SheetTable";
import type { PrintableStudentReport } from "@/hooks/reports/useStudentReportExport";
import { reportMessages } from "@/i18n/report-messages";
import styles from "./StudentReportPrint.module.css";

export function StudentReportPrint({ report }: { report: PrintableStudentReport | null }) {
  if (!report) return null;
  const { metadata, rows, locale, columnKeys } = report;
  const semester = metadata.semester;
  if (!semester) return null;
  const t = reportMessages[locale];
  return createPortal(
    <section className={styles.root} aria-label={t.title}>
      <h1 className="text-xl font-bold">{t.title}</h1>
      <p className="mb-4 mt-2 text-sm">
        {t.studentList} · {semester.year} {semester.type} · {rows.length} {t.records}
      </p>
      <SheetTable
        columns={studentReportColumns(t, Boolean(metadata.canManageAllFaculties)).filter((column) =>
          columnKeys.includes(column.key),
        )}
        data={rows}
        rowKey={(row) => row.id}
        ordinalLabel={t.ordinal}
        autoHeight
      />
    </section>,
    document.body,
  );
}
