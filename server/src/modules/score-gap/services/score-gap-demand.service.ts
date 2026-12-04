import { Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { scoreGapCtes } from "@modules/score-gap/queries/score-gap-scope.query";
import {
  coverCriterion,
  type Coverage,
  type CoverageEvent,
  type CoverageStudent,
} from "@modules/score-gap/services/score-gap-coverage";
import type { ScoreGapFilters } from "@modules/score-gap/types";

/** Extra seats offered on top of the number of students missing points on a criterion. */
const CAPACITY_BUFFER = 1.1;

export type DemandEvent = CoverageEvent & {
  name: string;
  location: string;
  timeStart: Date;
};

export type CriterionDemand = {
  criteriaId: string;
  title: string;
  maxPoints: number;
  studentsMissing: number;
  avgMissing: number;
  maxMissing: number;
  /** Students missing 1-5, 6-10 and more than 10 points on this criterion. */
  distribution: { low: number; medium: number; high: number };
  /** Events of this criterion that have not ended yet. */
  upcomingEvents: number;
  events: DemandEvent[];
  /** Students who can, or still cannot, get their missing points from those events. */
  coveredStudents: number;
  shortStudents: number;
  /** Hints for the next event: points closing every remaining gap, seats with a small buffer. */
  suggestedPoints: number;
  suggestedCapacity: number;
};

export type DemandBreakdownRow = {
  criteriaId: string;
  studentsMissing: number;
};

export type FacultyDemand = DemandBreakdownRow & {
  /** Null for students whose class leads to no faculty. */
  facultyId: string | null;
  facultyName: string | null;
};
export type ClassDemand = DemandBreakdownRow & {
  classId: string;
  classCode: string;
  facultyId: string | null;
};

export type ScoreGapDemand = {
  totalStudents: number;
  studentsWithGap: number;
  /** Students whom the planned events cannot bring to the maximum on some criterion. */
  studentsShort: number;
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

type UpcomingEvent = DemandEvent & { criteriaId: string };
type StudentGap = CoverageStudent & { criteriaId: string };

function toCriterionDemand(row: CriterionRow, events: UpcomingEvent[], coverage: Coverage) {
  return {
    criteriaId: row.criteriaId,
    title: row.title,
    maxPoints: row.maxPoints,
    studentsMissing: row.studentsMissing,
    avgMissing: row.avgMissing,
    maxMissing: row.maxMissing,
    distribution: { low: row.low, medium: row.medium, high: row.high },
    upcomingEvents: events.length,
    events: events.map(({ criteriaId: _criteriaId, ...event }) => event),
    coveredStudents: coverage.coveredStudents,
    shortStudents: coverage.shortStudents,
    suggestedPoints: Math.max(0, ...coverage.remaining.map((item) => item.points)),
    suggestedCapacity: Math.ceil(coverage.shortStudents * CAPACITY_BUFFER),
  } satisfies CriterionDemand;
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
      WHERE ${MISSING} > 0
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
  const [upcoming, gaps] = await Promise.all([
    prisma.event.findMany({
      where: { semesterId: filters.semesterId, timeEnd: { gt: new Date() } },
      select: {
        id: true,
        criteriaId: true,
        name: true,
        location: true,
        timeStart: true,
        points: true,
        capacity: true,
        registeredCount: true,
      },
      orderBy: [{ timeStart: "asc" }, { id: "asc" }],
    }),
    prisma.$queryRaw<StudentGap[]>(Prisma.sql`
      WITH ${ctes}
      SELECT g."studentId" AS "studentId", g."criteriaId" AS "criteriaId",
        ${MISSING}::integer AS "missing"
      FROM gap g
      WHERE ${MISSING} > 0
    `),
  ]);
  const registrations = upcoming.length
    ? await prisma.eventRegistration.findMany({
        where: { status: "REGISTERED", eventId: { in: upcoming.map((event) => event.id) } },
        select: { eventId: true, studentId: true },
      })
    : [];
  const registered = new Set(registrations.map((item) => `${item.eventId}:${item.studentId}`));
  const studentsShort = new Set<string>();
  const demand = criteria.map((row) => {
    const events = upcoming.filter((event) => event.criteriaId === row.criteriaId);
    const coverage = coverCriterion(
      gaps.filter((item) => item.criteriaId === row.criteriaId),
      events,
      registered,
    );
    coverage.remaining.forEach((item) => studentsShort.add(item.studentId));
    return toCriterionDemand(row, events, coverage);
  });
  return {
    totalStudents: totals[0]?.totalStudents ?? 0,
    studentsWithGap: totals[0]?.studentsWithGap ?? 0,
    studentsShort: studentsShort.size,
    criteria: demand,
    byFaculty: faculties,
    byClass: classes,
  };
}
