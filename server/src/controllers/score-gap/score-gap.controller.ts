import type { Request, Response } from "express";

import {
  parseGapFilters,
  parseScopeFilters,
  parseSort,
  parseSummaryTarget,
} from "@controllers/score-gap/score-gap.parsers";
import type { AuthContext } from "@middleware/auth.middleware";
import { getScoreGapSummary, listScoreGaps } from "@modules/score-gap";
import { parsePagination } from "@utils/pagination";

const auth = (res: Response) => (res.locals.auth as AuthContext).sub;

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
