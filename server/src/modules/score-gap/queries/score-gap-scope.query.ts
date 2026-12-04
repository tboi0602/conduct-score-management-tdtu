import { Prisma } from "@prisma/client";

import { minScoreFor } from "@modules/conduct-score/services/conduct-score-calculation.service";
import type { ScoreGapFilters, ScoreGapScopeFilters } from "@modules/score-gap/types";

function scopeConditions(
  scopeFacultyId: string | undefined,
  filters: ScoreGapScopeFilters,
): Prisma.Sql[] {
  const conditions: Prisma.Sql[] = [];
  if (scopeFacultyId) conditions.push(Prisma.sql`fac."id" = ${scopeFacultyId}::uuid`);
  if (filters.facultyId) conditions.push(Prisma.sql`fac."id" = ${filters.facultyId}::uuid`);
  if (filters.noFaculty) conditions.push(Prisma.sql`fac."id" IS NULL`);
  if (filters.majorId) conditions.push(Prisma.sql`mj."id" = ${filters.majorId}::uuid`);
  if (filters.classId) conditions.push(Prisma.sql`cl."id" = ${filters.classId}::uuid`);
  const search = filters.search?.trim();
  if (search) {
    // `search` arrives already LIKE-escaped by `searchInput`.
    const pattern = `%${search}%`;
    conditions.push(
      Prisma.sql`(st."studentCode" ILIKE ${pattern} OR us."name" ILIKE ${pattern} OR us."email" ILIKE ${pattern})`,
    );
  }
  return conditions;
}

/**
 * Columns carried from `student_scope` through `per_student`. Listed once so SELECT and
 * GROUP BY cannot drift apart.
 */
const STUDENT_COLUMNS = [
  "studentId",
  "studentCode",
  "name",
  "email",
  "classId",
  "classCode",
  "className",
  "majorId",
  "majorName",
  "facultyId",
  "facultyName",
  "scoreId",
  "totalScore",
  "ranking",
  "status",
] as const;

const studentColumnList = (alias: string) =>
  Prisma.raw(STUDENT_COLUMNS.map((column) => `${alias}."${column}"`).join(", "));

/**
 * CTE chain used by every score-gap query:
 * - `student_scope`: students in scope with their stored score for the semester;
 * - `gap`: student x criterion with the projected score (a draft score will still receive the
 *   criterion's default points when finalized, so they are counted as already earned);
 * - `per_student`: one row per student that still misses points.
 *
 * `ranking` and `target` narrow `student_scope` on the stored ranking and total, so they also
 * narrow `gap`. `criteriaId` only filters `per_student`, so per-criterion figures stay complete.
 */
export function scoreGapCtes(
  scopeFacultyId: string | undefined,
  filters: ScoreGapFilters,
): Prisma.Sql {
  const conditions = scopeConditions(scopeFacultyId, filters);
  if (filters.ranking) {
    conditions.push(
      Prisma.sql`COALESCE(cs."ranking", 'POOR'::"Ranking") = ${filters.ranking}::"Ranking"`,
    );
  }
  if (filters.target) {
    const minScore = minScoreFor(filters.target);
    const total = Prisma.sql`COALESCE(cs."totalScore", 0)`;
    conditions.push(Prisma.sql`${total} < ${minScore}::integer`);
    if (filters.within !== undefined) {
      conditions.push(Prisma.sql`${minScore}::integer - ${total} <= ${filters.within}::integer`);
    }
  }
  const where = conditions.length
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
  const criteriaCondition = filters.criteriaId
    ? Prisma.sql`AND bool_or(g."criteriaId" = ${filters.criteriaId}::uuid AND g."maxPoints" > g."score")`
    : Prisma.empty;

  return Prisma.sql`
    student_scope AS (
      SELECT
        st."id" AS "studentId",
        st."studentCode" AS "studentCode",
        us."name" AS "name",
        us."email" AS "email",
        cl."id" AS "classId",
        cl."code" AS "classCode",
        cl."name" AS "className",
        mj."id" AS "majorId",
        mj."name" AS "majorName",
        fac."id" AS "facultyId",
        fac."name" AS "facultyName",
        cs."id" AS "scoreId",
        COALESCE(cs."totalScore", 0) AS "totalScore",
        COALESCE(cs."ranking", 'POOR'::"Ranking") AS "ranking",
        cs."status" AS "status"
      FROM "students" st
      INNER JOIN "users" us ON us."id" = st."userId"
      LEFT JOIN "classes" cl ON cl."id" = st."classId"
      LEFT JOIN "majors" mj ON mj."id" = cl."majorId"
      LEFT JOIN "faculties" fac ON fac."id" = mj."facultyId"
      LEFT JOIN "conduct_scores" cs
        ON cs."studentId" = st."id" AND cs."semesterId" = ${filters.semesterId}::uuid
      ${where}
    ),
    gap AS (
      SELECT
        ss."studentId" AS "studentId",
        cr."id" AS "criteriaId",
        cr."createdAt" AS "criteriaCreatedAt",
        cr."maxPoints" AS "maxPoints",
        LEAST(
          cr."maxPoints",
          GREATEST(
            0,
            COALESCE(tot."rawScore", 0) + CASE
              WHEN COALESCE(ss."status", 'DRAFT'::"ConductScoreStatus") = 'DRAFT'
                AND cr."defaultPoints" > 0
                AND NOT EXISTS (
                  SELECT 1 FROM "conduct_score_entries" entry
                  WHERE entry."conductScoreId" = ss."scoreId"
                    AND entry."criteriaId" = cr."id"
                    AND entry."source" = 'DEFAULT_CRITERION'::"ConductScoreEntrySource"
                )
              THEN cr."defaultPoints"
              ELSE 0
            END
          )
        )::integer AS "score"
      FROM student_scope ss
      CROSS JOIN "criteria" cr
      LEFT JOIN "conduct_score_criterion_totals" tot
        ON tot."conductScoreId" = ss."scoreId" AND tot."criteriaId" = cr."id"
      -- Bonus criteria are never "missing", and a full total has nothing left to make up.
      WHERE cr."maxPoints" > 0 AND NOT cr."isBonus" AND ss."totalScore" < 100
    ),
    per_student AS (
      SELECT
        ${studentColumnList("ss")},
        SUM(g."maxPoints" - g."score")::integer AS "totalMissing",
        jsonb_agg(
          jsonb_build_object(
            'criteriaId', g."criteriaId",
            'maxPoints', g."maxPoints",
            'score', g."score",
            'missing', g."maxPoints" - g."score"
          )
          ORDER BY g."criteriaCreatedAt", g."criteriaId"
        ) AS "criteria"
      FROM student_scope ss
      INNER JOIN gap g ON g."studentId" = ss."studentId"
      GROUP BY ${studentColumnList("ss")}
      HAVING SUM(g."maxPoints" - g."score") > 0 ${criteriaCondition}
    )
  `;
}
