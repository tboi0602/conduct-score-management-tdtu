import type { Ranking } from "@prisma/client";

/** Filters that decide which students are in scope (shared by every score-gap query). */
export type ScoreGapScopeFilters = {
  semesterId: string;
  search?: string;
  facultyId?: string;
  majorId?: string;
  classId?: string;
  /** Only students whose class leads to no faculty. */
  noFaculty?: boolean;
};

export type ScoreGapFilters = ScoreGapScopeFilters & {
  ranking?: Ranking;
  /** Only students still missing points on this criterion. */
  criteriaId?: string;
  /** Only students whose stored total is below the minimum score of this ranking. */
  target?: Ranking;
  /** With `target`: only students at most this many points away from it. */
  within?: number;
};

export type ScoreGapSort = "missing" | "score" | "code";

export type CriterionGap = {
  criteriaId: string;
  maxPoints: number;
  score: number;
  missing: number;
};

export type ScoreGapStudent = {
  student: {
    id: string;
    studentCode: string;
    name: string;
    email: string;
    class: { id: string; code: string; name: string } | null;
    major: string | null;
    faculty: string | null;
  };
  totalScore: number;
  ranking: Ranking;
  status: "DRAFT" | "FINAL" | null;
  totalMissing: number;
  /** Points needed to reach `target`; null when no target was requested. */
  pointsToTarget: number | null;
  criteria: CriterionGap[];
};
