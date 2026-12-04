"use client";

import { useEffect } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useBulkConductScoreAdjustment } from "@/hooks/conduct-score/useBulkConductScoreAdjustment";
import { useConductScoreFilters } from "@/hooks/conduct-score/useConductScoreFilters";
import { useConductScoreFinalization } from "@/hooks/conduct-score/useConductScoreFinalization";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { queryKeys } from "@/lib/query-keys";
import { conductScoreService } from "@/services/conduct-scores";

export function useConductScoresManagement() {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const { can } = useAdminAccess();
  const filterState = useConductScoreFilters();
  const { filters } = filterState;
  const list = usePaginatedData(
    queryKeys.conductScores.list(filters),
    (page, limit) => conductScoreService.list(page, limit, filters),
    20,
    { enabled: filterState.ready, staleTime: 30_000 },
  );
  const selectableIds = list.items
    .filter((item) => item.score?.status !== "FINAL")
    .map((item) => item.student.id);
  const selection = usePageSelection(selectableIds);
  const filterSignature = JSON.stringify(filters);
  useEffect(() => {
    selection.clear();
  }, [filterSignature]);
  const finalization = useConductScoreFinalization(selection.clear);
  const adjustment = useBulkConductScoreAdjustment(filters.semesterId);
  const referenceError = filterState.semesters.error ?? filterState.academicOptions.error;
  const requestError = referenceError ?? list.requestError;

  return {
    ...filterState,
    ...list,
    t,
    locale,
    selection,
    finalization,
    adjustment,
    selectableIds,
    canFinalize: can("conduct-score.finalize"),
    canAdjust: can("conduct-score.manage"),
    isLoading: filterState.semesters.isPending || (filterState.ready && list.isLoading),
    listError: requestError ? extractServerErrorMessage(requestError, t.loadError) : null,
    reload: async () => {
      await Promise.all([
        list.reload(),
        filterState.semesters.refetch(),
        filterState.academicOptions.refetch(),
      ]);
    },
  };
}
