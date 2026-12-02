"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { scoreGapService } from "@/services/score-gap";
import type { ScoreGapFilters } from "@/types/score-gap";

export function useScoreGapDemand(filters: ScoreGapFilters) {
  return useQuery({
    queryKey: queryKeys.scoreGaps.demand(filters),
    queryFn: () => scoreGapService.demand(filters),
    enabled: Boolean(filters.semesterId),
    staleTime: 30_000,
  });
}
