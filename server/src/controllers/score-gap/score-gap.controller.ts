import type { Request, Response } from "express";

import {
  parseGapFilters,
  parseKpiTargets,
  parseScopeFilters,
  parseSort,
  parseSummaryTarget,
} from "@controllers/score-gap/score-gap.parsers";
import type { AuthContext } from "@middleware/auth.middleware";
import {
  buildScoreGapWorkbook,
  getFacultyKpi,
  getScoreGapDemand,
  getScoreGapGroups,
  getScoreGapSummary,
  listScoreGaps,
} from "@modules/score-gap";
import { uuidInput } from "@utils/crudValidation";
import { parsePagination } from "@utils/pagination";

const auth = (res: Response) => (res.locals.auth as AuthContext).sub;

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function list(req: Request, res: Response) {
  const result = await listScoreGaps(
    auth(res),
    parsePagination(req.query, { maxOffset: 10000 }),
    parseGapFilters(req.query),
    parseSort(req.query.sort),
  );
  res.json({ ok: true, data: result.items, pagination: result.pagination });
}

export async function summary(req: Request, res: Response) {
  const { target, within } = parseSummaryTarget(req.query);
  res.json({
    ok: true,
    data: await getScoreGapSummary(auth(res), parseScopeFilters(req.query), target, within),
  });
}

export async function demand(req: Request, res: Response) {
  res.json({ ok: true, data: await getScoreGapDemand(auth(res), parseGapFilters(req.query)) });
}

export async function groups(req: Request, res: Response) {
  res.json({ ok: true, data: await getScoreGapGroups(auth(res), parseGapFilters(req.query)) });
}

export async function facultyKpi(req: Request, res: Response) {
  res.json({
    ok: true,
    data: await getFacultyKpi(
      auth(res),
      uuidInput(req.query.semesterId, "semesterId"),
      parseKpiTargets(req.query),
    ),
  });
}

export async function exportReport(req: Request, res: Response) {
  const workbook = await buildScoreGapWorkbook(auth(res), parseGapFilters(req.query));
  res.setHeader("Content-Type", XLSX_CONTENT_TYPE);
  res.setHeader("Content-Disposition", 'attachment; filename="score-gap-report.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
}
