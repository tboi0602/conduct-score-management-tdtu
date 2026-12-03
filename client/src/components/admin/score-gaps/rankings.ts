import { CONDUCT_SCORE_RANKINGS } from "@/hooks/conduct-score/useConductScoreFilters";
import type { ConductScoreRanking } from "@/types/conduct-score";

/** Highest ranking first. */
export const RANKINGS: readonly ConductScoreRanking[] = CONDUCT_SCORE_RANKINGS;

export function nextRanking(ranking: ConductScoreRanking): ConductScoreRanking | undefined {
  return RANKINGS[RANKINGS.indexOf(ranking) - 1];
}
