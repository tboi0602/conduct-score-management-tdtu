import { describe, expect, it } from "vitest";

import { toKpiMetrics } from "../../src/modules/score-gap/services/faculty-kpi.service";

const targets = { maxPoorPercent: 5, minFairOrAbovePercent: 80 };
const ranking = (overrides: Partial<Record<string, number>>) => ({
  EXCELLENT: 0,
  GOOD: 0,
  FAIR: 0,
  AVERAGE: 0,
  POOR: 0,
  ...overrides,
});

describe("toKpiMetrics", () => {
  it("computes percentages over rated students and compares them with the targets", () => {
    const metrics = toKpiMetrics(
      { totalStudents: 120, ratedStudents: 100 },
      ranking({ EXCELLENT: 10, GOOD: 40, FAIR: 30, AVERAGE: 15, POOR: 5 }),
      targets,
    );
    expect(metrics.poorPercent).toBe(5);
    expect(metrics.fairOrAbovePercent).toBe(80);
    expect(metrics.meetsPoorTarget).toBe(true);
    expect(metrics.meetsFairOrAboveTarget).toBe(true);
    expect(metrics.totalStudents).toBe(120);
  });

  it("flags a faculty that misses a target", () => {
    const metrics = toKpiMetrics(
      { totalStudents: 50, ratedStudents: 50 },
      ranking({ FAIR: 20, AVERAGE: 20, POOR: 10 }),
      targets,
    );
    expect(metrics.poorPercent).toBe(20);
    expect(metrics.fairOrAbovePercent).toBe(40);
    expect(metrics.meetsPoorTarget).toBe(false);
    expect(metrics.meetsFairOrAboveTarget).toBe(false);
  });

  it("leaves the verdict unset when nobody is rated", () => {
    const metrics = toKpiMetrics({ totalStudents: 30, ratedStudents: 0 }, ranking({}), targets);
    expect(metrics.poorPercent).toBe(0);
    expect(metrics.meetsPoorTarget).toBeNull();
    expect(metrics.meetsFairOrAboveTarget).toBeNull();
  });

  it("rounds to two decimals", () => {
    const metrics = toKpiMetrics(
      { totalStudents: 3, ratedStudents: 3 },
      ranking({ FAIR: 1, POOR: 2 }),
      targets,
    );
    expect(metrics.poorPercent).toBe(66.67);
  });
});
