"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { scoreGapMessages } from "@/i18n";
import { scoreGapService } from "@/services/score-gap";
import type { ScoreGapFilters } from "@/types/score-gap";

const FILE_NAME = "score-gap-report.xlsx";

export function useScoreGapExport(filters: ScoreGapFilters) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const api = useApi();
  const exportReport = () =>
    api.execute(() => scoreGapService.exportReport(filters), {
      successMessage: t.exportSuccess,
      fallbackMessage: t.exportError,
      onSuccess: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = FILE_NAME;
        link.click();
        URL.revokeObjectURL(url);
      },
    });
  return { exportReport, isExporting: api.isLoading };
}
