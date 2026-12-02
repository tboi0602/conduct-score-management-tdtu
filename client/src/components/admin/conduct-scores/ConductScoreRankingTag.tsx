"use client";

import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { StatusTag, type StatusTagTone } from "@/components/ui/StatusTag";
import type { ConductScoreRanking } from "@/types/conduct-score";

const RANKING_TONE: Record<ConductScoreRanking, StatusTagTone> = {
  EXCELLENT: "success",
  GOOD: "success",
  FAIR: "info",
  AVERAGE: "warning",
  POOR: "danger",
};

export function ConductScoreRankingTag({ ranking }: { ranking?: ConductScoreRanking }) {
  const { locale } = useLanguage();
  return (
    <StatusTag tone={RANKING_TONE[ranking ?? "POOR"]}>{rankingLabel(ranking, locale)}</StatusTag>
  );
}
