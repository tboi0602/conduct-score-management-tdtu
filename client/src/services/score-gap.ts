import { authBlob, authHttp } from "@/services/http";
import type { PaginatedResponse } from "@/types/admin";
import type {
  ScoreGapDemand,
  ScoreGapFilters,
  ScoreGapGroup,
  ScoreGapSort,
  ScoreGapStudent,
  ScoreGapSummary,
} from "@/types/score-gap";

type Data<T> = { ok: true; data: T };

function toQuery(filters: ScoreGapFilters, extra: Record<string, string> = {}) {
  const query = new URLSearchParams(extra);
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return query.toString();
}

export const scoreGapService = {
  list: (page: number, limit: number, filters: ScoreGapFilters, sort: ScoreGapSort) =>
    authHttp<PaginatedResponse<ScoreGapStudent>>(
      `/api/v1/score-gaps?${toQuery(filters, { page: String(page), limit: String(limit), sort })}`,
    ),
  summary: (filters: ScoreGapFilters) =>
    authHttp<Data<ScoreGapSummary>>(`/api/v1/score-gaps/summary?${toQuery(filters)}`),
  demand: (filters: ScoreGapFilters) =>
    authHttp<Data<ScoreGapDemand>>(`/api/v1/score-gaps/demand?${toQuery(filters)}`),
  groups: (filters: ScoreGapFilters) =>
    authHttp<Data<ScoreGapGroup[]>>(`/api/v1/score-gaps/groups?${toQuery(filters)}`),
  exportReport: (filters: ScoreGapFilters) =>
    authBlob(`/api/v1/score-gaps/export?${toQuery(filters)}`),
};
