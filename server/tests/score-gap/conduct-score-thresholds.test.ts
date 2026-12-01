import { describe, expect, it } from "vitest";

import {
  RANKING_THRESHOLDS,
  minScoreFor,
  pointsToReach,
  rankingFor,
} from "../../src/modules/conduct-score/services/conduct-score-calculation.service";

describe("conduct score thresholds", () => {
  it("keeps the existing ranking boundaries", () => {
    expect(rankingFor(100)).toBe("EXCELLENT");
    expect(rankingFor(90)).toBe("EXCELLENT");
    expect(rankingFor(89)).toBe("GOOD");
    expect(rankingFor(80)).toBe("GOOD");
    expect(rankingFor(79)).toBe("FAIR");
    expect(rankingFor(65)).toBe("FAIR");
    expect(rankingFor(64)).toBe("AVERAGE");
    expect(rankingFor(50)).toBe("AVERAGE");
    expect(rankingFor(49)).toBe("POOR");
    expect(rankingFor(0)).toBe("POOR");
  });

  it("lists thresholds from highest to lowest", () => {
    const scores = RANKING_THRESHOLDS.map((item) => item.minScore);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("returns the minimum score of a ranking", () => {
    expect(minScoreFor("GOOD")).toBe(80);
    expect(minScoreFor("POOR")).toBe(0);
  });

  it("computes the points still needed to reach a target", () => {
    expect(pointsToReach("GOOD", 72)).toBe(8);
    expect(pointsToReach("GOOD", 80)).toBe(0);
    expect(pointsToReach("GOOD", 95)).toBe(0);
    expect(pointsToReach("POOR", 10)).toBe(0);
  });
});
