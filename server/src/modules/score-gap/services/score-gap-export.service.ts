import ExcelJS from "exceljs";
import { Prisma, type Ranking } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { scoreGapCtes } from "@modules/score-gap/queries/score-gap-scope.query";
import {
  getScoreGapDemand,
  type ScoreGapDemand,
} from "@modules/score-gap/services/score-gap-demand.service";
import type { ScoreGapFilters } from "@modules/score-gap/types";
import { ApiError } from "@utils/ApiError";
import { t } from "../../../i18n";

/** Upper bound of student rows in one workbook; larger reports must be narrowed by filter. */
export const EXPORT_ROW_LIMIT = 20_000;

type GapRow = {
  criteriaId: string;
  studentCode: string;
  name: string;
  email: string;
  classCode: string | null;
  facultyName: string | null;
  totalScore: number;
  ranking: Ranking;
  score: number;
  maxPoints: number;
};

// Excel forbids these characters in a sheet name and caps its length at 31.
const INVALID_SHEET_CHARS = /[\\/?*[\]:]/g;

function sheetName(title: string, used: Set<string>): string {
  const base = title.replace(INVALID_SHEET_CHARS, " ").trim().slice(0, 28) || "Sheet";
  let name = base;
  for (let index = 2; used.has(name.toLowerCase()); index += 1) name = `${base} ${index}`;
  used.add(name.toLowerCase());
  return name;
}

function styleHeader(sheet: ExcelJS.Worksheet): void {
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function addSummarySheet(workbook: ExcelJS.Workbook, demand: ScoreGapDemand, used: Set<string>) {
  const sheet = workbook.addWorksheet(sheetName(t("scoreGap.exportSummarySheet"), used));
  sheet.columns = [
    { header: t("scoreGap.exportCriterion"), key: "title", width: 42 },
    { header: t("scoreGap.exportMaxPoints"), key: "maxPoints", width: 14 },
    { header: t("scoreGap.exportStudentsMissing"), key: "studentsMissing", width: 20 },
    { header: t("scoreGap.exportAvgMissing"), key: "avgMissing", width: 18 },
    { header: t("scoreGap.exportMaxMissing"), key: "maxMissing", width: 18 },
    { header: t("scoreGap.exportLow"), key: "low", width: 16 },
    { header: t("scoreGap.exportMedium"), key: "medium", width: 16 },
    { header: t("scoreGap.exportHigh"), key: "high", width: 20 },
    { header: t("scoreGap.exportSuggestedCapacity"), key: "suggestedCapacity", width: 16 },
    { header: t("scoreGap.exportSuggestedPoints"), key: "suggestedPoints", width: 20 },
  ];
  for (const item of demand.criteria) {
    sheet.addRow({ ...item, ...item.distribution });
  }
  styleHeader(sheet);
}

function addCriterionSheet(
  workbook: ExcelJS.Workbook,
  title: string,
  rows: GapRow[],
  used: Set<string>,
) {
  const sheet = workbook.addWorksheet(sheetName(title, used));
  sheet.columns = [
    { header: t("scoreGap.exportNo"), key: "no", width: 6 },
    { header: t("scoreGap.exportStudentCode"), key: "studentCode", width: 14 },
    { header: t("scoreGap.exportName"), key: "name", width: 28 },
    { header: t("scoreGap.exportClass"), key: "classCode", width: 14 },
    { header: t("scoreGap.exportFaculty"), key: "facultyName", width: 28 },
    { header: t("scoreGap.exportEmail"), key: "email", width: 30 },
    { header: t("scoreGap.exportTotalScore"), key: "totalScore", width: 12 },
    { header: t("scoreGap.exportRanking"), key: "ranking", width: 14 },
    { header: t("scoreGap.exportScore"), key: "score", width: 12 },
    { header: t("scoreGap.exportMaxPoints"), key: "maxPoints", width: 12 },
    { header: t("scoreGap.exportMissing"), key: "missing", width: 12 },
  ];
  rows.forEach((row, index) => {
    sheet.addRow({
      ...row,
      no: index + 1,
      ranking: t(`scoreGap.${row.ranking}`),
      missing: row.maxPoints - row.score,
    });
  });
  styleHeader(sheet);
}

/** Excel report: a summary sheet plus one sheet per criterion listing the students missing it. */
export async function buildScoreGapWorkbook(
  userId: string,
  filters: ScoreGapFilters,
): Promise<ExcelJS.Workbook> {
  const scopeFacultyId = await facultyScope(userId);
  const demand = await getScoreGapDemand(userId, filters);
  const rows = await prisma.$queryRaw<GapRow[]>(Prisma.sql`
    WITH ${scoreGapCtes(scopeFacultyId, { ...filters, criteriaId: undefined })}
    SELECT
      g."criteriaId" AS "criteriaId",
      ss."studentCode" AS "studentCode",
      ss."name" AS "name",
      ss."email" AS "email",
      ss."classCode" AS "classCode",
      ss."facultyName" AS "facultyName",
      ss."totalScore" AS "totalScore",
      ss."ranking" AS "ranking",
      g."score" AS "score",
      g."maxPoints" AS "maxPoints"
    FROM gap g
    INNER JOIN student_scope ss ON ss."studentId" = g."studentId"
    WHERE g."maxPoints" > g."score"
    ORDER BY ss."classCode" ASC NULLS LAST, ss."studentCode" ASC
    LIMIT ${EXPORT_ROW_LIMIT + 1}
  `);
  if (rows.length > EXPORT_ROW_LIMIT) {
    throw new ApiError(
      400,
      t("scoreGap.exportTooLarge", { max: EXPORT_ROW_LIMIT }),
      "SCORE_GAP_EXPORT_TOO_LARGE",
    );
  }

  const workbook = new ExcelJS.Workbook();
  const used = new Set<string>();
  addSummarySheet(workbook, demand, used);
  for (const [index, criterion] of demand.criteria.entries()) {
    addCriterionSheet(
      workbook,
      `${index + 1}. ${criterion.title}`,
      rows.filter((row) => row.criteriaId === criterion.criteriaId),
      used,
    );
  }
  return workbook;
}
