"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/api/useApi";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { queryKeys } from "@/lib/query-keys";
import { conductScoreService } from "@/services/conduct-scores";
import type { ConductScoreFilters } from "@/types/conduct-score";

type FinalizationTarget = {
  mode: "selected" | "filtered";
  filters: ConductScoreFilters;
  studentIds?: string[];
};

export function useConductScoreFinalization(onSuccess: () => void) {
  const [target, setTarget] = useState<FinalizationTarget | null>(null);
  const { execute, isLoading, error, clearError } = useApi();
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const { showToast } = useToast();
  const client = useQueryClient();

  async function confirm() {
    if (!target || isLoading) return;
    const { semesterId, ...filters } = target.filters;
    await execute(
      () =>
        conductScoreService.bulkFinalize({ semesterId, filters, studentIds: target.studentIds }),
      {
        fallbackMessage: t.bulkFinalizeError,
        onSuccess: async ({ data }) => {
          showToast(t.bulkFinalizeSuccess.replace("{count}", String(data.finalized)));
          setTarget(null);
          onSuccess();
          await Promise.all([
            client.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
            client.invalidateQueries({ queryKey: queryKeys.dashboardAll }),
          ]);
        },
      },
    );
  }

  return {
    target,
    isLoading,
    error,
    confirm,
    open: (filters: ConductScoreFilters, studentIds?: string[]) => {
      clearError();
      setTarget({
        mode: studentIds ? "selected" : "filtered",
        filters: { ...filters },
        studentIds: studentIds ? [...studentIds] : undefined,
      });
    },
    close: () => {
      if (!isLoading) setTarget(null);
    },
  };
}
