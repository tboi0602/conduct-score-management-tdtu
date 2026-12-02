"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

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
  const { semesterId, search, facultyId, majorId, classId, target, within } = filters;
  const summaryFilters = { semesterId, search, facultyId, majorId, classId, target, within };
  const summary = useQuery({
    queryKey: queryKeys.scoreGaps.summary(summaryFilters),
    queryFn: () => scoreGapService.summary(summaryFilters),
    enabled,
    staleTime: 30_000,
  });
  return { list, summary: summary.data?.data, sort, setSort };
}
