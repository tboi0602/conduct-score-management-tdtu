import type { Request, Response } from "express";
import * as criteria from "@modules/criteria";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";
import { parsePagination } from "@utils/pagination";
import {
  integerInput,
  objectInput,
  optionalQuery,
  searchInput,
  textInput,
  uuidInput,
} from "@utils/crudValidation";

function parseInput(req: Request): criteria.CriteriaInput {
  const body = objectInput(req.body);
  const maxPoints = integerInput(body.maxPoints === undefined ? 0 : body.maxPoints, "maxPoints");
  const defaultPoints = integerInput(
    body.defaultPoints === undefined ? 0 : body.defaultPoints,
    "defaultPoints",
  );
  if (defaultPoints > maxPoints) {
    throw new ApiError(400, t("criteria.defaultPointsExceedMax"));
  }
  return {
    title: textInput(body.title, "title"),
    maxPoints,
    defaultPoints,
    isBonus: body.isBonus === true,
  };
}

export async function listCriteria(req: Request, res: Response): Promise<void> {
  const result = await criteria.listCriteria(parsePagination(req.query, { maxOffset: 10000 }), {
    search: optionalQuery(req.query.search, searchInput),
  });
  res.json({ ok: true, data: result.items, pagination: result.pagination });
}

export async function getCriteria(req: Request, res: Response): Promise<void> {
  res.json({
    ok: true,
    data: await criteria.findCriteriaById(uuidInput(req.params.id)),
  });
}

export async function createCriteria(req: Request, res: Response): Promise<void> {
  res.status(201).json({ ok: true, data: await criteria.createCriteria(parseInput(req)) });
}

export async function updateCriteria(req: Request, res: Response): Promise<void> {
  res.json({
    ok: true,
    data: await criteria.updateCriteria(uuidInput(req.params.id), parseInput(req)),
  });
}

export async function deleteCriteria(req: Request, res: Response): Promise<void> {
  await criteria.deleteCriteria(uuidInput(req.params.id));
  res.status(204).end();
}
