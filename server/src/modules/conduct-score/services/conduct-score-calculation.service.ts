import type { Ranking } from "@prisma/client";

/** Minimum total score for each ranking, highest first. The lowest ranking has no minimum. */
export const RANKING_THRESHOLDS = [
  { ranking: "EXCELLENT", minScore: 90 },
  { ranking: "GOOD", minScore: 80 },
  { ranking: "FAIR", minScore: 65 },
  { ranking: "AVERAGE", minScore: 50 },
] as const satisfies ReadonlyArray<{ ranking: Ranking; minScore: number }>;

/** Rankings ordered from the lowest to the highest. */
export const RANKING_ORDER: readonly Ranking[] = ["POOR", "AVERAGE", "FAIR", "GOOD", "EXCELLENT"];

export function rankingFor(score: number): Ranking {
  return RANKING_THRESHOLDS.find((item) => score >= item.minScore)?.ranking ?? "POOR";
}

/** Minimum total score needed to reach a ranking (0 for the lowest). */
export function minScoreFor(ranking: Ranking): number {
  return RANKING_THRESHOLDS.find((item) => item.ranking === ranking)?.minScore ?? 0;
}

/** Points still needed to reach `target` from `score`; 0 when already reached. */
export function pointsToReach(target: Ranking, score: number): number {
  return Math.max(0, minScoreFor(target) - score);
}

export function cappedCriterionScore(rawScore: number, maximum: number): number {
  return Math.min(Math.max(rawScore, 0), maximum);
}

export function boundedTotalScore(score: number): number {
  return Math.min(100, Math.max(0, score));
}
