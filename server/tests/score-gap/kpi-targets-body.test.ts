import { describe, expect, it } from "vitest";

import { parseKpiTargetsBody } from "../../src/controllers/score-gap/score-gap.parsers";

const FACULTY_ID = "84f08e61-3183-4905-8b7a-6f5f064085ff";

describe("parseKpiTargetsBody", () => {
  it("treats a missing or null facultyId as the school-wide default", () => {
    const expected = { maxPoorPercent: 5, minFairOrAbovePercent: 80 };
    expect(parseKpiTargetsBody({ ...expected }).facultyId).toBeNull();
    expect(parseKpiTargetsBody({ facultyId: null, ...expected }).facultyId).toBeNull();
    expect(parseKpiTargetsBody({ ...expected }).targets).toEqual(expected);
  });

  it("accepts a faculty override", () => {
    const parsed = parseKpiTargetsBody({
      facultyId: FACULTY_ID,
      maxPoorPercent: 0,
      minFairOrAbovePercent: 100,
    });
    expect(parsed.facultyId).toBe(FACULTY_ID);
    expect(parsed.targets).toEqual({ maxPoorPercent: 0, minFairOrAbovePercent: 100 });
  });

  it.each([
    [{ maxPoorPercent: -1, minFairOrAbovePercent: 80 }],
    [{ maxPoorPercent: 5, minFairOrAbovePercent: 101 }],
    [{ maxPoorPercent: 5.5, minFairOrAbovePercent: 80 }],
    [{ maxPoorPercent: "5", minFairOrAbovePercent: 80 }],
    [{ maxPoorPercent: 5 }],
  ])("rejects invalid percentages %j", (body) => {
    expect(() => parseKpiTargetsBody(body)).toThrow();
  });

  it("rejects a malformed facultyId", () => {
    expect(() =>
      parseKpiTargetsBody({ facultyId: "nope", maxPoorPercent: 5, minFairOrAbovePercent: 80 }),
    ).toThrow();
  });
});
