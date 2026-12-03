import type { ConductScoreStatus, PrismaClient } from "@prisma/client";

import {
  boundedTotalScore,
  cappedCriterionScore,
  rankingFor,
} from "../../src/modules/conduct-score/services/conduct-score-calculation.service";

type DemoScoreInput = {
  student: { id: string; studentCode: string };
  semesterId: string;
  targetScore: number;
  status: ConductScoreStatus;
};

/**
 * Seeds a demo score as per-criterion entries, then derives the criterion totals and the
 * stored total from every entry so the three never disagree.
 */
export async function seedDemoConductScore(
  prisma: PrismaClient,
  { student, semesterId, targetScore, status }: DemoScoreInput,
) {
  const criteria = await prisma.criteria.findMany({
    where: { maxPoints: { gt: 0 } },
    orderBy: [{ defaultPoints: "desc" }, { createdAt: "asc" }],
    select: { id: true, maxPoints: true, defaultPoints: true },
  });
  const conductScore = await prisma.conductScore.upsert({
    where: { studentId_semesterId: { studentId: student.id, semesterId } },
    update: { status },
    create: { studentId: student.id, semesterId, status },
  });

  await prisma.conductScoreEntry.deleteMany({
    where: {
      conductScoreId: conductScore.id,
      OR: [
        { idempotencyKey: `demo-default-${student.studentCode}` },
        { idempotencyKey: { startsWith: `demo-score-${student.studentCode}-` } },
      ],
    },
  });

  let remaining = targetScore;
  for (const [index, criterion] of criteria.entries()) {
    const points = Math.min(remaining, criterion.defaultPoints || criterion.maxPoints);
    if (points <= 0) continue;
    remaining -= points;
    await prisma.conductScoreEntry.create({
      data: {
        conductScoreId: conductScore.id,
        criteriaId: criterion.id,
        points,
        source: criterion.defaultPoints > 0 ? "DEFAULT_CRITERION" : "LEGACY_IMPORT",
        reason: "Dữ liệu điểm mẫu học kỳ HK1 2026",
        idempotencyKey: `demo-score-${student.studentCode}-${index}`,
      },
    });
  }

  const sums = await prisma.conductScoreEntry.groupBy({
    by: ["criteriaId"],
    where: { conductScoreId: conductScore.id },
    _sum: { points: true },
  });
  let total = 0;
  for (const criterion of criteria) {
    const rawScore = sums.find((item) => item.criteriaId === criterion.id)?._sum.points ?? 0;
    const cappedScore = cappedCriterionScore(rawScore, criterion.maxPoints);
    total += cappedScore;
    await prisma.conductScoreCriterionTotal.upsert({
      where: {
        conductScoreId_criteriaId: { conductScoreId: conductScore.id, criteriaId: criterion.id },
      },
      update: { rawScore, cappedScore },
      create: { conductScoreId: conductScore.id, criteriaId: criterion.id, rawScore, cappedScore },
    });
  }

  const totalScore = boundedTotalScore(total);
  await prisma.conductScore.update({
    where: { id: conductScore.id },
    data: { totalScore, ranking: rankingFor(totalScore) },
  });
  return totalScore;
}
