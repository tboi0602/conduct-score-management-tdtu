import type { ConductScoreRanking } from "@/types/conduct-score";

/** Highest ranking first. */
export const RANKINGS: ConductScoreRanking[] = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"];

export function nextRanking(ranking: ConductScoreRanking): ConductScoreRanking | undefined {
  return RANKINGS[RANKINGS.indexOf(ranking) - 1];
}
