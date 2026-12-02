"use client";

import { useMemo } from "react";
import { SheetTable } from "@/components/ui/SheetTable";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { attendanceMessages } from "@/i18n/attendance-messages";
import type { useAttendanceImport } from "@/hooks/attendance/useAttendanceImport";

type PreviewRow = ReturnType<typeof useAttendanceImport>["preview"][number];

export function AttendanceImportPreview({ rows }: { rows: PreviewRow[] }) {
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const definitions = useMemo<ColumnDef<PreviewRow>[]>(() => {
    const labels = {
      QUALIFIED: t.importQualified,
      BELOW_THRESHOLD: t.importBelowThreshold,
      INVALID_SCORE: t.importInvalidScore,
      INVALID_IDENTIFIER: t.importInvalid,
    };
    return [
      {
        key: "identifier",
        title: t.importPreview,
        render: (row) => (
          <span className="block max-w-64 whitespace-normal break-all">
            {row.identifier || "—"}
          </span>
        ),
      },
      { key: "score", title: t.importScore, render: (row) => row.scoreText || "—" },
      { key: "result", title: t.result, render: (row) => labels[row.status] },
    ];
  }, [t]);
  const { visibleColumns } = useColumns(definitions);

  return (
    <div className="mt-4 max-h-72 overflow-auto rounded-xl border border-[#d4e0ee]">
      <SheetTable columns={visibleColumns} data={rows} rowKey={(row) => row.id} autoHeight />
    </div>
  );
}
