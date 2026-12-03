"use client";

import { Plus } from "lucide-react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SheetTable } from "@/components/ui/SheetTable";
import { StatusTag } from "@/components/ui/StatusTag";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useCreateDemandEvent } from "@/hooks/score-gap/useCreateDemandEvent";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { scoreGapMessages } from "@/i18n";
import type { CriterionDemand } from "@/types/score-gap";

export function DemandCriteriaTable({
  rows,
  semesterId,
  titleFor,
  viewingId,
  onView,
}: {
  rows: CriterionDemand[];
  semesterId: string;
  titleFor: (id: string, fallback: string) => string;
  viewingId?: string;
  onView: (row: CriterionDemand) => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const createEvent = useCreateDemandEvent(semesterId);
  const { can } = useAdminAccess();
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
    numberColumn("studentsMissing", t.studentsMissing, (row) => row.studentsMissing),
    numberColumn("avgMissing", t.avgMissing, (row) => row.avgMissing),
    numberColumn("upcomingEvents", t.upcomingEvents, (row) => row.upcomingEvents),
    {
      key: "covered",
      title: t.coveredStudents,
      align: "center",
      render: (row) => `${row.coveredStudents}/${row.studentsMissing}`,
    },
    {
      key: "plan",
      title: t.planStatus,
      render: (row) => {
        if (!row.studentsMissing) return <StatusTag>{t.noNeed}</StatusTag>;
        if (!row.shortStudents) return <StatusTag tone="success">{t.enoughPoints}</StatusTag>;
        return (
          <StatusTag tone="danger">
            {row.upcomingEvents
              ? t.needMorePoints.replace("{points}", String(row.suggestedPoints))
              : t.noEventYet}
          </StatusTag>
        );
      },
    },
    ...(can("event.create")
      ? [
          {
            key: "action",
            title: t.action,
            render: (row: CriterionDemand) =>
              row.studentsMissing ? (
                <Button
                  size="sm"
                  variant={row.shortStudents ? "primary" : "secondary"}
                  onClick={() => createEvent(row)}
                >
                  <Plus size={14} />
                  {t.createEvent}
                </Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <SheetTable
      columns={columns}
      data={[...rows].sort(
        (a, b) => b.shortStudents - a.shortStudents || b.studentsMissing - a.studentsMissing,
      )}
      rowKey={(row) => row.criteriaId}
      emptyTitle={t.noData}
      autoHeight
      onRowClick={onView}
      activeRowId={viewingId}
    />
  );
}
