"use client";

import { useState } from "react";

import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { queryKeys } from "@/lib/query-keys";
import { scoreGapService } from "@/services/score-gap";
import type { ScoreGapFilters, ScoreGapSort } from "@/types/score-gap";

export function useScoreGaps(filters: ScoreGapFilters) {
  const [sort, setSort] = useState<ScoreGapSort>("missing");
  const enabled = Boolean(filters.semesterId);
  const list = usePaginatedData(
    queryKeys.scoreGaps.list(filters, sort),
    (page, limit) => scoreGapService.list(page, limit, filters, sort),
    50,
    { enabled, staleTime: 30_000 },
  );
  return { list, sort, setSort };
}
