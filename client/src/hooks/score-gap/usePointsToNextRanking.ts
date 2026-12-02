"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { scoreGapService } from "@/services/score-gap";
import type { ConductScoreRanking } from "@/types/conduct-score";
import type { ScoreGapStudent } from "@/types/score-gap";

/** Asks the server for the points to `target`, so ranking thresholds are not copied here. */
export function usePointsToNextRanking(
  row: ScoreGapStudent | null,
  semesterId: string,
  target: ConductScoreRanking | undefined,
) {
  const filters = { semesterId, search: row?.student.studentCode, target };
  const query = useQuery({
    queryKey: queryKeys.scoreGaps.list(filters, "code"),
    queryFn: () => scoreGapService.list(1, 20, filters, "code"),
    enabled: Boolean(row && target),
    staleTime: 30_000,
  });
  return query.data?.data.find((item) => item.student.id === row?.student.id)?.pointsToTarget;
}
