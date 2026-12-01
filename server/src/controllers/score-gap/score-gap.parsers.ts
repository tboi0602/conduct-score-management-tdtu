import type { Request } from "express";
import type { Ranking } from "@prisma/client";

import {
  DEFAULT_KPI_TARGETS,
  type ScoreGapFilters,
  type ScoreGapScopeFilters,
  type ScoreGapSort,
} from "@modules/score-gap";
import { enumInput, optionalQuery, searchInput, uuidInput } from "@utils/crudValidation";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";

const RANKINGS = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"] as const;
const SORTS = ["missing", "score", "code"] as const;
const DEFAULT_TARGET: Ranking = "GOOD";
const DEFAULT_WITHIN = 10;
const MAX_WITHIN = 100;

export function parseScopeFilters(query: Request["query"]): ScoreGapScopeFilters {
  return {
    semesterId: uuidInput(query.semesterId, "semesterId"),
    search: optionalQuery(query.search, searchInput),
    facultyId: optionalQuery(query.facultyId, (value) => uuidInput(value, "facultyId")),
    majorId: optionalQuery(query.majorId, (value) => uuidInput(value, "majorId")),
    classId: optionalQuery(query.classId, (value) => uuidInput(value, "classId")),
  };
}

export function parseRanking(value: unknown, field: string): Ranking {
  return enumInput(value, RANKINGS, field);
}

function parseWithin(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value) || Number(value) > MAX_WITHIN) {
    throw new ApiError(400, t("scoreGap.invalidWithin", { max: MAX_WITHIN }));
  }
  return Number(value);
}

export function parseGapFilters(query: Request["query"]): ScoreGapFilters {
  return {
    ...parseScopeFilters(query),
    ranking: optionalQuery(query.ranking, (value) => parseRanking(value, "ranking")),
    criteriaId: optionalQuery(query.criteriaId, (value) => uuidInput(value, "criteriaId")),
    target: optionalQuery(query.target, (value) => parseRanking(value, "target")),
    within: optionalQuery(query.within, parseWithin),
  };
}

function parsePercent(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value) || Number(value) > 100) {
    throw new ApiError(400, t("scoreGap.invalidPercent"));
  }
  return Number(value);
}

export function parseKpiTargets(query: Request["query"]) {
  return {
    maxPoorPercent:
      optionalQuery(query.maxPoorPercent, parsePercent) ?? DEFAULT_KPI_TARGETS.maxPoorPercent,
    minFairOrAbovePercent:
      optionalQuery(query.minFairOrAbovePercent, parsePercent) ??
      DEFAULT_KPI_TARGETS.minFairOrAbovePercent,
  };
}

export function parseSort(value: unknown): ScoreGapSort {
  return optionalQuery(value, (input) => enumInput(input, SORTS, "sort")) ?? "missing";
}

export function parseSummaryTarget(query: Request["query"]) {
  return {
    target: optionalQuery(query.target, (value) => parseRanking(value, "target")) ?? DEFAULT_TARGET,
    within: optionalQuery(query.within, parseWithin) ?? DEFAULT_WITHIN,
  };
}
