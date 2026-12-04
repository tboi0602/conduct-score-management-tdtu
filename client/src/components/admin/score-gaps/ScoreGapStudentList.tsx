"use client";

import { ArrowLeft } from "lucide-react";
import { useState } from "react";

import { ScoreGapStudentDetail } from "@/components/admin/score-gaps/ScoreGapStudentDetail";
import { useScoreGapColumns } from "@/components/admin/score-gaps/useScoreGapColumns";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SheetTable } from "@/components/ui/SheetTable";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useScoreGaps } from "@/hooks/score-gap/useScoreGaps";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapFilters, ScoreGapSort, ScoreGapStudent } from "@/types/score-gap";

/** Students missing points in a scope; one student's progress replaces the table in place. */
export function ScoreGapStudentList({
  title,
  filters,
  criteria,
  onBack,
}: {
  title: string;
  filters: ScoreGapFilters;
  criteria: Array<{ id: string; title: string }>;
  onBack: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { list, sort, setSort } = useScoreGaps(filters);
  const [viewing, setViewing] = useState<ScoreGapStudent | null>(null);
  const columns = useScoreGapColumns(filters, criteria, setViewing);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 bg-[#f7f9fc] p-3">
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" onClick={viewing ? () => setViewing(null) : onBack}>
          <ArrowLeft size={14} />
          {viewing ? t.backToList : t.backToPlan}
        </Button>
        <h2 className="text-sm font-bold text-[#102a50]">
          {viewing ? `${viewing.student.name} · ${viewing.student.studentCode}` : title}
        </h2>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-[#dce4ef] bg-white">
        {viewing ? (
          <div className="h-full overflow-y-auto p-4">
            <ScoreGapStudentDetail
              row={viewing}
              semesterId={filters.semesterId}
              criteria={criteria}
            />
          </div>
        ) : (
          <SheetTable
            columns={columns}
            data={list.items}
            rowKey={(row) => row.student.id}
            isLoading={list.isLoading}
            error={
              list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null
            }
            onRetry={() => void list.reload()}
            pagination={list.pagination}
            onPageChange={list.setPage}
            sortBy={sort}
            sortOrder={sort === "missing" ? "desc" : "asc"}
            onSort={(key) => setSort(key as ScoreGapSort)}
            emptyTitle={t.noData}
            onRowClick={setViewing}
          />
        )}
      </div>
    </div>
  );
}
