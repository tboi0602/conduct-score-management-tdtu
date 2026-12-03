"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { scoreGapService } from "@/services/score-gap";
import type { ScoreGapFilters } from "@/types/score-gap";

export function useScoreGapGroups(filters: ScoreGapFilters) {
  return useQuery({
    queryKey: queryKeys.scoreGaps.groups(filters),
    queryFn: () => scoreGapService.groups(filters),
    enabled: Boolean(filters.semesterId),
    staleTime: 30_000,
    // A 400 (scope too large) will not succeed on retry.
    retry: false,
  });
}
