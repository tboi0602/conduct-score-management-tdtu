import { Prisma, type Ranking } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import {
  RANKING_ORDER,
  minScoreFor,
  pointsToReach,
} from "@modules/conduct-score/services/conduct-score-calculation.service";
import { scoreGapCtes } from "@modules/score-gap/queries/score-gap-scope.query";
import type {
  CriterionGap,
  ScoreGapFilters,
  ScoreGapScopeFilters,
  ScoreGapSort,
  ScoreGapStudent,
} from "@modules/score-gap/types";
import { createPaginationMeta, type PaginationParams } from "@utils/pagination";

type ScoreGapRow = {
  studentId: string;
  studentCode: string;
  name: string;
  email: string;
  classId: string | null;
  classCode: string | null;
  className: string | null;
  majorName: string | null;
  facultyName: string | null;
  totalScore: number;
  ranking: Ranking;
  status: "DRAFT" | "FINAL" | null;
  totalMissing: number;
  criteria: CriterionGap[];
  totalCount: number;
};

const ORDER_BY: Record<ScoreGapSort, Prisma.Sql> = {
  missing: Prisma.sql`"totalMissing" DESC, "studentCode" ASC`,
  score: Prisma.sql`"totalScore" ASC, "totalMissing" DESC, "studentCode" ASC`,
  code: Prisma.sql`"studentCode" ASC`,
};

/** Condition on `student_scope`: stored total below `target`, at most `within` points away. */
function targetCondition(target: Ranking, within: number): Prisma.Sql {
  const minScore = minScoreFor(target);
  return Prisma.sql`"totalScore" < ${minScore}::integer AND ${minScore}::integer - "totalScore" <= ${within}::integer`;
}

function toStudent(row: ScoreGapRow, target?: Ranking): ScoreGapStudent {
  return {
    student: {
      id: row.studentId,
      studentCode: row.studentCode,
      name: row.name,
      email: row.email,
      class: row.classId
        ? { id: row.classId, code: row.classCode ?? "", name: row.className ?? "" }
        : null,
      major: row.majorName,
      faculty: row.facultyName,
    },
    totalScore: row.totalScore,
    ranking: row.ranking,
    status: row.status,
    totalMissing: row.totalMissing,
    pointsToTarget: target ? pointsToReach(target, row.totalScore) : null,
    criteria: row.criteria,
  };
}

/** Students still missing points on at least one criterion, as a paginated matrix. */
export async function listScoreGaps(
  userId: string,
  params: PaginationParams,
  filters: ScoreGapFilters,
  sort: ScoreGapSort = "missing",
) {
  const scopeFacultyId = await facultyScope(userId);
  const rows = await prisma.$queryRaw<ScoreGapRow[]>(Prisma.sql`
    WITH ${scoreGapCtes(scopeFacultyId, filters)}
    SELECT per_student.*, COUNT(*) OVER()::integer AS "totalCount"
    FROM per_student
    ORDER BY ${ORDER_BY[sort]}
    LIMIT ${params.limit} OFFSET ${params.skip}
  `);
  return {
    items: rows.map((row) => toStudent(row, filters.target)),
    pagination: createPaginationMeta(rows[0]?.totalCount ?? 0, params),
  };
}

export type ScoreGapSummary = {
  totalStudents: number;
  studentsWithGap: number;
  byRanking: Record<Ranking, number>;
  target: Ranking;
  within: number;
  /** Students below `target` and at most `within` points away from it. */
  withinReach: number;
};

export async function getScoreGapSummary(
  userId: string,
  filters: ScoreGapScopeFilters,
  target: Ranking,
  within: number,
): Promise<ScoreGapSummary> {
  const scopeFacultyId = await facultyScope(userId);
  const ctes = scoreGapCtes(scopeFacultyId, filters);
  const [rankings, gaps, reach] = await prisma.$transaction([
    prisma.$queryRaw<Array<{ ranking: Ranking; count: number }>>(Prisma.sql`
      WITH ${ctes}
      SELECT "ranking", COUNT(*)::integer AS "count" FROM student_scope GROUP BY "ranking"
    `),
    prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
      WITH ${ctes} SELECT COUNT(*)::integer AS "count" FROM per_student
    `),
    prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
      WITH ${ctes}
      SELECT COUNT(*)::integer AS "count" FROM student_scope
      WHERE ${targetCondition(target, within)}
    `),
  ]);
  const byRanking = Object.fromEntries(
    RANKING_ORDER.map((ranking) => [
      ranking,
      rankings.find((item) => item.ranking === ranking)?.count ?? 0,
    ]),
  ) as Record<Ranking, number>;
  return {
    totalStudents: Object.values(byRanking).reduce((sum, count) => sum + count, 0),
    studentsWithGap: gaps[0]?.count ?? 0,
    byRanking,
    target,
    within,
    withinReach: reach[0]?.count ?? 0,
  };
}
