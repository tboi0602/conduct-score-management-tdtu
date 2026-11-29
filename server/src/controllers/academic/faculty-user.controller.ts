import type { Request, Response } from "express";
import type { AuthContext } from "@middleware/auth.middleware";
import { listAssignableRolesForActor } from "@services/rbac/role-guard";
import * as service from "@services/academic/faculty-user.service";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";
import {
  objectInput,
  enumInput,
  optionalQuery,
  searchInput,
  textInput,
  uuidArrayInput,
  uuidInput,
} from "@utils/crudValidation";
import { parsePagination } from "@utils/pagination";

const actor = (res: Response) => (res.locals.auth as AuthContext).sub;
function input(req: Request): service.FacultyUserInput {
  const body = objectInput(req.body);
  const rawRoleIds = Array.isArray(body.roleIds) ? body.roleIds : [];
  if (rawRoleIds.some((id) => typeof id !== "string")) {
    throw new ApiError(400, t("academic.roleIdsMustBeStringArray"));
  }
  return {
    email: textInput(body.email, "email", 150),
    name: textInput(body.name, "name", 100),
    password: typeof body.password === "string" && body.password ? body.password : undefined,
    roleIds: rawRoleIds as string[],
    studentCode: typeof body.studentCode === "string" ? body.studentCode : null,
    classId: typeof body.classId === "string" ? uuidInput(body.classId, "classId") : null,
  };
}
export async function list(req: Request, res: Response) {
  const result = await service.listFacultyUsers(
    actor(res),
    parsePagination(req.query),
    optionalQuery(req.query.search, searchInput),
    optionalQuery(req.query.userType, (value) =>
      enumInput(value, ["STUDENT", "STAFF"] as const, "userType"),
    ),
  );
  res.json({ ok: true, data: result.items, pagination: result.pagination });
}
export async function assignableRoles(_req: Request, res: Response) {
  res.json({ ok: true, data: await listAssignableRolesForActor(actor(res)) });
}
export async function create(req: Request, res: Response) {
  res.status(201).json({ ok: true, data: await service.createFacultyUser(actor(res), input(req)) });
}
export async function update(req: Request, res: Response) {
  res.json({
    ok: true,
    data: await service.updateFacultyUser(actor(res), uuidInput(req.params.id), input(req)),
  });
}
export async function status(req: Request, res: Response) {
  const body = objectInput(req.body);
  if (body.status !== "ACTIVE" && body.status !== "DISABLED")
    throw new ApiError(400, t("academic.invalidStatus"));
  res.json({
    ok: true,
    data: await service.setFacultyStaffStatus(actor(res), uuidInput(req.params.id), body.status),
  });
}
export async function removeStudent(req: Request, res: Response) {
  await service.deleteFacultyStudent(actor(res), uuidInput(req.params.id));
  res.status(204).end();
}

export async function removeStudents(req: Request, res: Response) {
  const body = objectInput(req.body);
  res.json({
    ok: true,
    data: await service.deleteFacultyStudents(actor(res), uuidArrayInput(body.ids)),
  });
}

export async function statuses(req: Request, res: Response) {
  const body = objectInput(req.body);
  const nextStatus = enumInput(body.status, ["ACTIVE", "DISABLED"] as const, "status");
  res.json({
    ok: true,
    data: await service.setFacultyStaffStatuses(actor(res), uuidArrayInput(body.ids), nextStatus),
  });
}
