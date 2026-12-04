import type { Ranking } from "@prisma/client";
import type { Request, Response } from "express";

import type { AuthContext } from "@middleware/auth.middleware";
import * as service from "@modules/conduct-score";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";
import {
  objectInput,
  optionalQuery,
  searchInput,
  textInput,
  uuidInput,
} from "@utils/crudValidation";
import { parsePagination } from "@utils/pagination";

const auth = (res: Response) => (res.locals.auth as AuthContext).sub;
const semesterId = (value: unknown) => uuidInput(value, "semesterId");

function ranking(value: unknown): Ranking {
  if (typeof value !== "string") throw new ApiError(400, t("conductScore.invalidRanking"));
  if (!["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"].includes(value))
    throw new ApiError(400, t("conductScore.invalidRanking"));
  return value as Ranking;
}

export async function list(req: Request, res: Response) {
  const result = await service.listConductScores(
    auth(res),
    parsePagination(req.query, { maxOffset: 10000 }),
    {
      semesterId: semesterId(req.query.semesterId),
      search: optionalQuery(req.query.search, searchInput),
      facultyId: optionalQuery(req.query.facultyId, (value) => uuidInput(value, "facultyId")),
      majorId: optionalQuery(req.query.majorId, (value) => uuidInput(value, "majorId")),
      classId: optionalQuery(req.query.classId, (value) => uuidInput(value, "classId")),
      status: optionalQuery(req.query.status, (value) => {
        if (value !== "DRAFT" && value !== "FINAL")
          throw new ApiError(400, t("conductScore.invalidStatus"));
        return value;
      }),
      ranking: optionalQuery(req.query.ranking, ranking),
    },
  );
  res.json({ ok: true, data: result.items, pagination: result.pagination });
}

export async function detail(req: Request, res: Response) {
  res.json({
    ok: true,
    data: await service.getConductScore(
      auth(res),
      uuidInput(req.params.studentId, "studentId"),
      semesterId(req.query.semesterId),
    ),
  });
}

export async function mine(req: Request, res: Response) {
  res.json({
    ok: true,
    data: await service.getMyConductScore(auth(res), semesterId(req.query.semesterId)),
  });
}

export async function adjustment(req: Request, res: Response) {
  const body = objectInput(req.body);
  const points = Number(body.points);
  if (!Number.isInteger(points) || points < -100 || points > 100)
    throw new ApiError(400, t("conductScore.pointsRange"));
  const reason = textInput(body.reason, "reason", 500);
  if (reason.length < 5) throw new ApiError(400, t("conductScore.reasonMinLength"));
  const result = textInput(body.result, "result", 100);
  res.status(201).json({
    ok: true,
    data: await service.addAdjustment(auth(res), uuidInput(req.params.studentId, "studentId"), {
      semesterId: semesterId(body.semesterId),
      criteriaId: uuidInput(body.criteriaId, "criteriaId"),
      points,
      reason,
      result,
    }),
  });
}

export async function bulkAdjustment(req: Request, res: Response) {
  const body = objectInput(req.body);
  if (!Array.isArray(body.studentCodes) || body.studentCodes.length === 0) {
    throw new ApiError(400, t("conductScore.studentCodesNonEmptyArray"));
  }
  if (body.studentCodes.length > 5_000) {
    throw new ApiError(400, t("conductScore.studentCodesMaxItems"));
  }
  const studentCodes = [
    ...new Set(
      body.studentCodes.map((value) => {
        if (typeof value !== "string")
          throw new ApiError(400, t("conductScore.invalidStudentCode"));
        const code = value.trim();
        if (!code || code.length > 50)
          throw new ApiError(400, t("conductScore.invalidStudentCode"));
        return code;
      }),
    ),
  ];
  const reason = textInput(body.reason, "reason", 500);
  if (reason.length < 5) throw new ApiError(400, t("conductScore.reasonMinLength"));
  res.status(201).json({
    ok: true,
    data: await service.addBulkAdjustment(auth(res), {
      operationId: uuidInput(body.operationId, "operationId"),
      semesterId: semesterId(body.semesterId),
      criteriaId: uuidInput(body.criteriaId, "criteriaId"),
      reason,
      result: textInput(body.result, "result", 100),
      studentCodes,
    }),
  });
}

export async function bulkFinalize(req: Request, res: Response) {
  const body = objectInput(req.body);
  const selectedStudentIds = body.studentIds;
  let studentIds: string[] | undefined;
  if (selectedStudentIds !== undefined) {
    if (
      !Array.isArray(selectedStudentIds) ||
      selectedStudentIds.length === 0 ||
      selectedStudentIds.length > 10_000
    ) {
      throw new ApiError(400, t("conductScore.studentIdsRange"));
    }
    studentIds = [...new Set(selectedStudentIds.map((value) => uuidInput(value, "studentId")))];
  }
  const rawFilters = objectInput(body.filters ?? {});
  const filters: service.ConductScoreFilters = {
    semesterId: semesterId(body.semesterId),
    search: optionalQuery(rawFilters.search, searchInput),
    facultyId: optionalQuery(rawFilters.facultyId, (value) => uuidInput(value, "facultyId")),
    majorId: optionalQuery(rawFilters.majorId, (value) => uuidInput(value, "majorId")),
    classId: optionalQuery(rawFilters.classId, (value) => uuidInput(value, "classId")),
    status: optionalQuery(rawFilters.status, (value) => {
      if (value !== "DRAFT" && value !== "FINAL")
        throw new ApiError(400, t("conductScore.invalidStatus"));
      return value;
    }),
    ranking: optionalQuery(rawFilters.ranking, ranking),
  };
  const result = await service.bulkFinalizeConductScores(auth(res), filters, studentIds);
  res.json({ ok: true, data: result });
}

export async function finalize(req: Request, res: Response) {
  const body = objectInput(req.body);
  res.json({
    ok: true,
    data: await service.changeFinalization(
      auth(res),
      uuidInput(req.params.studentId, "studentId"),
      semesterId(body.semesterId),
      "FINALIZED",
    ),
  });
}

export async function reopen(req: Request, res: Response) {
  const body = objectInput(req.body);
  const reason = textInput(body.reason, "reason", 500);
  if (reason.length < 5) throw new ApiError(400, t("conductScore.reasonMinLength"));
  res.json({
    ok: true,
    data: await service.changeFinalization(
      auth(res),
      uuidInput(req.params.studentId, "studentId"),
      semesterId(body.semesterId),
      "REOPENED",
      reason,
    ),
  });
}
