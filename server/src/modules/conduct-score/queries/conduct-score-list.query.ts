import type { Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { scoreSelect } from "@modules/conduct-score/queries/conduct-score-select.query";
import type { PaginationParams } from "@utils/pagination";

function listSelect(semesterId: string) {
  return {
    id: true,
    studentCode: true,
    user: { select: { name: true, email: true } },
    class: {
      select: { id: true, code: true, name: true, major: { select: { name: true } } },
    },
    conductScores: { where: { semesterId }, select: scoreSelect, take: 1 },
  } satisfies Prisma.StudentSelect;
}

/**
 * Pages students with finalized scores after all others, each group ordered by student code.
 * Prisma cannot order by a filtered to-many relation, so the two groups are queried separately.
 */
export async function findConductScoreStudents(
  where: Prisma.StudentWhereInput,
  semesterId: string,
  { skip, limit }: PaginationParams,
) {
  const final = { semesterId, status: "FINAL" as const };
  const openWhere: Prisma.StudentWhereInput = { AND: [where, { conductScores: { none: final } }] };
  const finalWhere: Prisma.StudentWhereInput = { AND: [where, { conductScores: { some: final } }] };
  const query = {
    select: listSelect(semesterId),
    orderBy: [{ studentCode: "asc" as const }, { id: "asc" as const }],
  };

  const [total, openTotal] = await prisma.$transaction([
    prisma.student.count({ where }),
    prisma.student.count({ where: openWhere }),
  ]);
  const open = await prisma.student.findMany({ ...query, where: openWhere, skip, take: limit });
  const finalized =
    open.length < limit
      ? await prisma.student.findMany({
          ...query,
          where: finalWhere,
          skip: Math.max(0, skip - openTotal),
          take: limit - open.length,
        })
      : [];

  return { total, students: [...open, ...finalized] };
}
