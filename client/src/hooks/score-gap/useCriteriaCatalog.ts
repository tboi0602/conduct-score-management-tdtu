"use client";

import { useQuery } from "@tanstack/react-query";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { criteriaTitleMessages } from "@/i18n";
import { queryKeys } from "@/lib/query-keys";
import { scoreGapService } from "@/services/score-gap";

/**
 * Criteria titles for columns and filters. Taken from the demand report so it only needs
 * `conduct-score.read`.
 */
export function useCriteriaCatalog(semesterId: string) {
  const { locale } = useLanguage();
  const query = useQuery({
    queryKey: queryKeys.scoreGaps.demand({ semesterId }),
    queryFn: () => scoreGapService.demand({ semesterId }),
    enabled: Boolean(semesterId),
    staleTime: 5 * 60_000,
  });
  const titleFor = (id: string, fallback: string) =>
    criteriaTitleMessages[id as keyof typeof criteriaTitleMessages]?.[locale] ?? fallback;
  const criteria = (query.data?.data.criteria ?? []).map((item) => ({
    id: item.criteriaId,
    title: titleFor(item.criteriaId, item.title),
  }));
  return { criteria, titleFor };
}
