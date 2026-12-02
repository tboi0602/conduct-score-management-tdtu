import { Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { scoreGapCtes } from "@modules/score-gap/queries/score-gap-scope.query";
import type { ScoreGapFilters } from "@modules/score-gap/types";

/** Extra seats offered on top of the number of students missing points on a criterion. */
const CAPACITY_BUFFER = 1.1;

export type CriterionDemand = {
  criteriaId: string;
  title: string;
  maxPoints: number;
  studentsMissing: number;
  avgMissing: number;
  maxMissing: number;
  /** Students missing 1-5, 6-10 and more than 10 points on this criterion. */
  distribution: { low: number; medium: number; high: number };
  /** Hints for the events to organize: seats with a small buffer, and typical points. */
  suggestedCapacity: number;
  suggestedPoints: number;
};

export type DemandBreakdownRow = {
  criteriaId: string;
  studentsMissing: number;
};

export type FacultyDemand = DemandBreakdownRow & { facultyId: string; facultyName: string };
export type ClassDemand = DemandBreakdownRow & {
  classId: string;
  classCode: string;
  facultyId: string | null;
};

export type ScoreGapDemand = {
  totalStudents: number;
  studentsWithGap: number;
  criteria: CriterionDemand[];
  byFaculty: FacultyDemand[];
  byClass: ClassDemand[];
};

type CriterionRow = {
  criteriaId: string;
  title: string;
  maxPoints: number;
  studentsMissing: number;
  avgMissing: number;
  maxMissing: number;
  low: number;
  medium: number;
  high: number;
};

const MISSING = Prisma.sql`(g."maxPoints" - g."score")`;

function toCriterionDemand(row: CriterionRow): CriterionDemand {
  return {
    criteriaId: row.criteriaId,
    title: row.title,
    maxPoints: row.maxPoints,
    studentsMissing: row.studentsMissing,
    avgMissing: row.avgMissing,
    maxMissing: row.maxMissing,
    distribution: { low: row.low, medium: row.medium, high: row.high },
    suggestedCapacity: Math.ceil(row.studentsMissing * CAPACITY_BUFFER),
    suggestedPoints: Math.min(row.maxMissing, Math.ceil(row.avgMissing)),
  };
}

/**
 * Demand for new events: for each criterion, how many students in scope still miss points and
 * by how much, plus the faculty and class they come from. The `criteriaId` filter is ignored
 * because the report always covers every criterion.
 */
export async function getScoreGapDemand(
  userId: string,
  filters: ScoreGapFilters,
): Promise<ScoreGapDemand> {
  const scopeFacultyId = await facultyScope(userId);
  const ctes = scoreGapCtes(scopeFacultyId, { ...filters, criteriaId: undefined });
  const [criteria, totals, faculties, classes] = await prisma.$transaction([
    prisma.$queryRaw<CriterionRow[]>(Prisma.sql`
      WITH ${ctes}
      SELECT
        cr."id" AS "criteriaId",
        cr."title" AS "title",
        cr."maxPoints" AS "maxPoints",
        (COUNT(*) FILTER (WHERE ${MISSING} > 0))::integer AS "studentsMissing",
        COALESCE(ROUND(AVG(${MISSING}) FILTER (WHERE ${MISSING} > 0), 1), 0)::float AS "avgMissing",
        COALESCE(MAX(${MISSING}), 0)::integer AS "maxMissing",
        (COUNT(*) FILTER (WHERE ${MISSING} BETWEEN 1 AND 5))::integer AS "low",
        (COUNT(*) FILTER (WHERE ${MISSING} BETWEEN 6 AND 10))::integer AS "medium",
        (COUNT(*) FILTER (WHERE ${MISSING} > 10))::integer AS "high"
      FROM gap g
      INNER JOIN "criteria" cr ON cr."id" = g."criteriaId"
      GROUP BY cr."id", cr."title", cr."maxPoints", cr."createdAt"
      ORDER BY cr."createdAt" ASC, cr."id" ASC
    `),
    prisma.$queryRaw<Array<{ totalStudents: number; studentsWithGap: number }>>(Prisma.sql`
      WITH ${ctes}
      SELECT
        (SELECT COUNT(*) FROM student_scope)::integer AS "totalStudents",
        (SELECT COUNT(*) FROM per_student)::integer AS "studentsWithGap"
    `),
    prisma.$queryRaw<FacultyDemand[]>(Prisma.sql`
      WITH ${ctes}
      SELECT
        ss."facultyId" AS "facultyId",
        ss."facultyName" AS "facultyName",
        g."criteriaId" AS "criteriaId",
        COUNT(*)::integer AS "studentsMissing"
      FROM gap g
      INNER JOIN student_scope ss ON ss."studentId" = g."studentId"
      WHERE ${MISSING} > 0 AND ss."facultyId" IS NOT NULL
      GROUP BY ss."facultyId", ss."facultyName", g."criteriaId"
      ORDER BY ss."facultyName" ASC, g."criteriaId" ASC
    `),
    prisma.$queryRaw<ClassDemand[]>(Prisma.sql`
      WITH ${ctes}
      SELECT
        ss."classId" AS "classId",
        ss."classCode" AS "classCode",
        ss."facultyId" AS "facultyId",
        g."criteriaId" AS "criteriaId",
        COUNT(*)::integer AS "studentsMissing"
      FROM gap g
      INNER JOIN student_scope ss ON ss."studentId" = g."studentId"
      WHERE ${MISSING} > 0 AND ss."classId" IS NOT NULL
      GROUP BY ss."classId", ss."classCode", ss."facultyId", g."criteriaId"
      ORDER BY ss."classCode" ASC, g."criteriaId" ASC
    `),
  ]);
  return {
    totalStudents: totals[0]?.totalStudents ?? 0,
    studentsWithGap: totals[0]?.studentsWithGap ?? 0,
    criteria: criteria.map(toCriterionDemand),
    byFaculty: faculties,
    byClass: classes,
  };
}
