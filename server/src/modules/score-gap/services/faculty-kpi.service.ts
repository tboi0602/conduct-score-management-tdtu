import { Prisma, type Ranking } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { RANKING_ORDER } from "@modules/conduct-score/services/conduct-score-calculation.service";
import {
  loadKpiTargets,
  type FacultyKpiTargets,
} from "@modules/score-gap/services/kpi-targets.service";

export type FacultyKpiRow = {
  facultyId: string;
  facultyCode: string;
  facultyName: string;
  /** Targets this faculty is measured against (its own override, else the default). */
  targets: FacultyKpiTargets;
  isOverride: boolean;
  totalStudents: number;
  /** Students that already have a conduct score for the semester; percentages use this base. */
  ratedStudents: number;
  byRanking: Record<Ranking, number>;
  poorPercent: number;
  fairOrAbovePercent: number;
  /** Null when no student is rated yet. */
  meetsPoorTarget: boolean | null;
  meetsFairOrAboveTarget: boolean | null;
};

export type FacultyKpi = {
  semesterId: string;
  defaultTargets: FacultyKpiTargets;
  overall: Omit<
    FacultyKpiRow,
    "facultyId" | "facultyCode" | "facultyName" | "targets" | "isOverride"
  >;
  faculties: FacultyKpiRow[];
};

type KpiRow = {
  facultyId: string;
  facultyCode: string;
  facultyName: string;
  totalStudents: number;
  ratedStudents: number;
  excellent: number;
  good: number;
  fair: number;
  average: number;
  poor: number;
};

const percent = (part: number, total: number) =>
  total ? Math.round((part / total) * 10_000) / 100 : 0;

export function toKpiMetrics(
  counts: Pick<KpiRow, "totalStudents" | "ratedStudents">,
  byRanking: Record<Ranking, number>,
  targets: FacultyKpiTargets,
) {
  const rated = counts.ratedStudents;
  const poorPercent = percent(byRanking.POOR, rated);
  const fairOrAbovePercent = percent(byRanking.FAIR + byRanking.GOOD + byRanking.EXCELLENT, rated);
  return {
    totalStudents: counts.totalStudents,
    ratedStudents: rated,
    byRanking,
    poorPercent,
    fairOrAbovePercent,
    meetsPoorTarget: rated ? poorPercent <= targets.maxPoorPercent : null,
    meetsFairOrAboveTarget: rated ? fairOrAbovePercent >= targets.minFairOrAbovePercent : null,
  };
}

/** Ranking distribution per faculty for a semester, compared with the configured KPI targets. */
export async function getFacultyKpi(userId: string, semesterId: string): Promise<FacultyKpi> {
  const scopeFacultyId = await facultyScope(userId);
  const { defaults, overrides } = await loadKpiTargets();
  const rows = await prisma.$queryRaw<KpiRow[]>(Prisma.sql`
    SELECT
      fac."id" AS "facultyId",
      fac."code" AS "facultyCode",
      fac."name" AS "facultyName",
      COUNT(st."id")::integer AS "totalStudents",
      COUNT(cs."id")::integer AS "ratedStudents",
      (COUNT(*) FILTER (WHERE cs."ranking" = 'EXCELLENT'::"Ranking"))::integer AS "excellent",
      (COUNT(*) FILTER (WHERE cs."ranking" = 'GOOD'::"Ranking"))::integer AS "good",
      (COUNT(*) FILTER (WHERE cs."ranking" = 'FAIR'::"Ranking"))::integer AS "fair",
      (COUNT(*) FILTER (WHERE cs."ranking" = 'AVERAGE'::"Ranking"))::integer AS "average",
      (COUNT(*) FILTER (WHERE cs."ranking" = 'POOR'::"Ranking"))::integer AS "poor"
    FROM "faculties" fac
    LEFT JOIN "majors" mj ON mj."facultyId" = fac."id"
    LEFT JOIN "classes" cl ON cl."majorId" = mj."id"
    LEFT JOIN "students" st ON st."classId" = cl."id"
    LEFT JOIN "conduct_scores" cs
      ON cs."studentId" = st."id" AND cs."semesterId" = ${semesterId}::uuid
    ${scopeFacultyId ? Prisma.sql`WHERE fac."id" = ${scopeFacultyId}::uuid` : Prisma.empty}
    GROUP BY fac."id", fac."code", fac."name"
    ORDER BY fac."name" ASC, fac."id" ASC
  `);

  const rankingCounts = (row: KpiRow): Record<Ranking, number> => ({
    EXCELLENT: row.excellent,
    GOOD: row.good,
    FAIR: row.fair,
    AVERAGE: row.average,
    POOR: row.poor,
  });
  const faculties = rows.map((row): FacultyKpiRow => {
    const override = overrides.get(row.facultyId);
    const targets = override ?? defaults;
    return {
      facultyId: row.facultyId,
      facultyCode: row.facultyCode,
      facultyName: row.facultyName,
      targets,
      isOverride: override !== undefined,
      ...toKpiMetrics(row, rankingCounts(row), targets),
    };
  });
  const overallCounts = Object.fromEntries(
    RANKING_ORDER.map((ranking) => [
      ranking,
      rows.reduce((sum, row) => sum + rankingCounts(row)[ranking], 0),
    ]),
  ) as Record<Ranking, number>;
  return {
    semesterId,
    defaultTargets: defaults,
    overall: toKpiMetrics(
      {
        totalStudents: rows.reduce((sum, row) => sum + row.totalStudents, 0),
        ratedStudents: rows.reduce((sum, row) => sum + row.ratedStudents, 0),
      },
      overallCounts,
      defaults,
    ),
    faculties,
  };
}
