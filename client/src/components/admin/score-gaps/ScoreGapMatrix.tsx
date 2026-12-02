"use client";

import { useState } from "react";

import { ScoreGapStudentDrawer } from "@/components/admin/score-gaps/ScoreGapStudentDrawer";
import { ScoreGapSummaryCards } from "@/components/admin/score-gaps/ScoreGapSummaryCards";
import { useScoreGapColumns } from "@/components/admin/score-gaps/useScoreGapColumns";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { SheetTable } from "@/components/ui/SheetTable";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import type { ScoreGapFilterState } from "@/hooks/score-gap/useScoreGapFilters";
import { useScoreGaps } from "@/hooks/score-gap/useScoreGaps";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapSort, ScoreGapStudent } from "@/types/score-gap";

export function ScoreGapMatrix({
  state,
  criteria,
}: {
  state: ScoreGapFilterState;
  criteria: Array<{ id: string; title: string }>;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const { filters } = state;
  const { list, summary, sort, setSort } = useScoreGaps(filters);
  const [viewing, setViewing] = useState<ScoreGapStudent | null>(null);
  const columns = useScoreGapColumns(filters, criteria, setViewing);

  return (
    <div className="relative flex h-full min-h-0">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {summary ? <ScoreGapSummaryCards summary={summary} state={state} /> : null}
        <div className="min-h-0 flex-1">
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
            activeRowId={viewing?.student.id}
          />
        </div>
      </div>
      <ScoreGapStudentDrawer
        row={viewing}
        semesterId={filters.semesterId}
        criteria={criteria}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
