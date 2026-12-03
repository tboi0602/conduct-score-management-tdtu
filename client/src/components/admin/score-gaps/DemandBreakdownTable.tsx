"use client";

import type { PivotRow } from "@/components/admin/score-gaps/demandPivot";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { SheetTable } from "@/components/ui/SheetTable";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { scoreGapMessages } from "@/i18n";

export function DemandBreakdownTable({
  ownerTitle,
  rows,
  criteria,
  onOpen,
}: {
  ownerTitle: string;
  rows: PivotRow[];
  criteria: Array<{ id: string; title: string }>;
  onOpen: (row: PivotRow) => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const columns: ColumnDef<PivotRow>[] = [
    { key: "owner", title: ownerTitle, minWidth: 200, render: (row) => row.label },
    ...criteria.map((criterion): ColumnDef<PivotRow> => ({
      key: criterion.id,
      title: criterion.title,
      wrapTitle: true,
      align: "center",
      render: (row) => row.counts[criterion.id] ?? 0,
    })),
  ];
  return (
    <SheetTable
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
      emptyTitle={t.noData}
      autoHeight
      onRowClick={onOpen}
    />
  );
}
