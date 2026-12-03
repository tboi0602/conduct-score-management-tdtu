"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { SheetTable } from "@/components/ui/SheetTable";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { scoreGapMessages } from "@/i18n";
import type { CriterionDemand } from "@/types/score-gap";

export function DemandCriteriaTable({
  rows,
  titleFor,
}: {
  rows: CriterionDemand[];
  titleFor: (id: string, fallback: string) => string;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const numberColumn = (
    key: string,
    title: string,
    value: (row: CriterionDemand) => number,
  ): ColumnDef<CriterionDemand> => ({ key, title, align: "center", render: value });

  const columns: ColumnDef<CriterionDemand>[] = [
    {
      key: "title",
      title: t.criterion,
      minWidth: 220,
      render: (row) => (
        <span className="block max-w-80 whitespace-normal font-semibold text-[#102a50]">
          {titleFor(row.criteriaId, row.title)}
        </span>
      ),
    },
    numberColumn("maxPoints", t.maxPoints, (row) => row.maxPoints),
    numberColumn("studentsMissing", t.studentsMissing, (row) => row.studentsMissing),
    numberColumn("avgMissing", t.avgMissing, (row) => row.avgMissing),
    numberColumn("maxMissing", t.maxMissing, (row) => row.maxMissing),
    numberColumn("low", t.low, (row) => row.distribution.low),
    numberColumn("medium", t.medium, (row) => row.distribution.medium),
    numberColumn("high", t.high, (row) => row.distribution.high),
    numberColumn("suggestedCapacity", t.suggestedCapacity, (row) => row.suggestedCapacity),
    numberColumn("suggestedPoints", t.suggestedPoints, (row) => row.suggestedPoints),
  ];

  return (
    <SheetTable
      columns={columns}
      data={rows}
      rowKey={(row) => row.criteriaId}
      emptyTitle={t.noData}
      autoHeight
    />
  );
}
