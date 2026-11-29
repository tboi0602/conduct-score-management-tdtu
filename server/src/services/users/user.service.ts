import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { redisClient } from "@redis";
import {
  assertAssignableRoles,
  getActorPermissions,
  withDefaultStudentRole,
} from "@services/rbac/role-guard";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";
import { runBulkAction } from "@utils/bulkAction";
import { createPaginationMeta, type PaginationParams } from "@utils/pagination";
import { deleteStudentAccount } from "@services/users/student-account-deletion.service";

export type UserInput = {
  email: string;
  name: string;
  password?: string | null;
  roleIds: string[];
  studentCode?: string | null;
  classId?: string | null;
  primaryFacultyId?: string | null;
};

export type UserFilters = {
  search?: string;
  facultyId?: string;
  majorId?: string;
  classId?: string;
  roleId?: string;
  userType?: "STUDENT" | "STAFF";
};

const STAFF_EMAIL_PATTERN = /^[^@\s]+@tdtu\.edu\.vn$/i;

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  isStudent: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  primaryFacultyId: true,
  primaryFaculty: { select: { id: true, code: true, name: true } },
  userRoles: { select: { role: { select: { id: true, code: true, displayName: true } } } },
  student: {
    select: {
      id: true,
      studentCode: true,
      classId: true,
      class: {
        select: {
          id: true,
          code: true,
          name: true,
          major: {
            select: {
              id: true,
              code: true,
              name: true,
              faculty: { select: { id: true, code: true, name: true } },
            },
          },
        },
      },
    },
  },
} as const;

export async function listUsers(
  params: PaginationParams,
  filters: UserFilters = {},
  actorId?: string,
) {
  const search = filters.search?.trim();
  const actorHasWildcard = actorId ? (await getActorPermissions(actorId)).has("*") : false;
  const conditions: Prisma.UserWhereInput[] = [];
  if (actorId) conditions.push({ id: { not: actorId } });
  if (search) {
    conditions.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { student: { is: { studentCode: { contains: search, mode: "insensitive" } } } },
      ],
    });
  }
  if (filters.roleId) conditions.push({ userRoles: { some: { roleId: filters.roleId } } });
  if (filters.userType === "STUDENT") conditions.push({ isStudent: true });
  if (filters.userType === "STAFF") {
    conditions.push({
      OR: [
        { isStudent: false },
        {
          isStudent: true,
          userRoles: {
            some: {
              role: { rolePermissions: { some: { permission: { permission: "admin.access" } } } },
            },
          },
        },
      ],
    });
    // Only full administrators may see other full administrators.
    if (!actorHasWildcard) {
      conditions.push({
        NOT: {
          userRoles: {
            some: { role: { rolePermissions: { some: { permission: { permission: "*" } } } } },
          },
        },
      });
    }
  }
  if (filters.classId) {
    conditions.push({ student: { is: { classId: filters.classId } } });
  } else if (filters.majorId) {
    conditions.push({ student: { is: { class: { is: { majorId: filters.majorId } } } } });
  } else if (filters.facultyId) {
    conditions.push({
      OR: [
        { student: { is: { class: { is: { major: { is: { facultyId: filters.facultyId } } } } } } },
        { isStudent: false, primaryFacultyId: filters.facultyId },
      ],
    });
  }
  const where: Prisma.UserWhereInput = conditions.length ? { AND: conditions } : {};
  const [total, items] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: publicUserSelect,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: params.skip,
      take: params.limit,
    }),
  ]);

  return { items, pagination: createPaginationMeta(total, params) };
}

export async function findUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
  if (!user) throw new ApiError(404, t("user.notFound"));
  return user;
}

async function getRoles(roleIds: string[]) {
  const uniqueIds = [...new Set(roleIds)];
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueIds } },
  });
  if (roles.length !== uniqueIds.length) throw new ApiError(400, t("user.rolesNotExist"));
  return roles;
}

function normalizeInput(input: UserInput) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!email) throw new ApiError(400, t("user.emailRequired"));
  if (email.length > 150) throw new ApiError(400, t("user.emailMaxLength"));
  if (!name) throw new ApiError(400, t("user.nameRequired"));
  if (name.length > 100) throw new ApiError(400, t("user.nameMaxLength"));
  if (input.password !== undefined && input.password !== null && input.password.length < 6) {
    throw new ApiError(400, t("user.passwordMinLength"));
  }
  return { email, name };
}

function validateStaffInput(
  input: UserInput,
  email: string,
  isStudent: boolean,
  requirePassword: boolean,
) {
  if (isStudent) return;

  if (!STAFF_EMAIL_PATTERN.test(email)) {
    throw new ApiError(400, t("user.staffEmailDomain"), "STAFF_EMAIL_INVALID", {
      email: ["Staff email must use the @tdtu.edu.vn domain"],
    });
  }
  if (requirePassword && !input.password) {
    throw new ApiError(400, t("user.staffPasswordRequired"), "STAFF_PASSWORD_REQUIRED", {
      password: ["Password is required for staff accounts"],
    });
  }
  if (!input.primaryFacultyId?.trim()) {
    throw new ApiError(
      400,
      "Primary faculty is required for staff accounts",
      "STAFF_FACULTY_REQUIRED",
      { primaryFacultyId: ["Select a primary faculty"] },
    );
  }
}

export async function createUser(actorId: string, input: UserInput) {
  const { email, name } = normalizeInput(input);
  const isStudent = Boolean(input.studentCode?.trim());
  const requestedRoleIds = isStudent ? await withDefaultStudentRole(input.roleIds) : input.roleIds;
  const roles = await assertAssignableRoles(actorId, requestedRoleIds, {
    targetIsStudent: isStudent,
  });
  validateStaffInput(input, email, isStudent, true);
  const studentCode = input.studentCode?.trim();
  if (isStudent && !studentCode) throw new ApiError(400, t("user.studentCodeRequiredForStudent"));
  const password = await bcrypt.hash(input.password?.trim() || "123456", 12);
  if (!isStudent && input.primaryFacultyId) {
    const faculty = await prisma.faculty.findUnique({
      where: { id: input.primaryFacultyId },
      select: { id: true },
    });
    if (!faculty)
      throw new ApiError(400, t("user.primaryFacultyNotExist"), "STAFF_FACULTY_NOT_FOUND", {
        primaryFacultyId: ["Primary faculty does not exist"],
      });
  }

  try {
    const userId = await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          email,
          name,
          password,
          isStudent,
          primaryFacultyId: isStudent ? null : (input.primaryFacultyId ?? null),
        },
      });
      if (roles.length) {
        await transaction.userRole.createMany({
          data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
        });
      }
      if (isStudent && studentCode) {
        await transaction.student.create({
          data: {
            userId: user.id,
            studentCode,
            classId: input.classId ?? null,
          },
        });
      }
      return user.id;
    });
    return findUserById(userId);
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function updateUser(actorId: string, id: string, input: UserInput) {
  const current = await prisma.user.findUnique({
    where: { id },
    include: { student: true, userRoles: { select: { roleId: true } } },
  });
  if (!current) throw new ApiError(404, t("user.notFound"));
  if (current.status === "DISABLED") throw new ApiError(400, t("user.disabledAccountCannotEdit"));

  const { email, name } = normalizeInput(input);
  const roles = await assertAssignableRoles(actorId, input.roleIds, {
    currentRoleIds: current.userRoles.map((ur) => ur.roleId),
    targetIsStudent: current.isStudent,
  });
  if (actorId === id) {
    const currentRoleIds = new Set(current.userRoles.map((ur) => ur.roleId));
    const nextRoleIds = new Set(roles.map((r) => r.id));
    const sameRoles =
      currentRoleIds.size === nextRoleIds.size &&
      [...currentRoleIds].every((roleId) => nextRoleIds.has(roleId));
    if (!sameRoles) {
      throw new ApiError(403, t("user.cannotAssignOwnRoles"));
    }
  }
  const isStudent = current.isStudent;
  validateStaffInput(input, email, isStudent, false);
  if (current.email === "admin" && (email !== "admin" || roles.length === 0)) {
    throw new ApiError(400, t("user.defaultAdminMustKeepEmailAndRole"));
  }

  const studentCode = input.studentCode?.trim() || current.student?.studentCode;
  if (isStudent && !studentCode) throw new ApiError(400, t("user.studentCodeRequiredForStudent"));
  const password = input.password ? await bcrypt.hash(input.password, 12) : undefined;
  if (!isStudent && input.primaryFacultyId) {
    const faculty = await prisma.faculty.findUnique({
      where: { id: input.primaryFacultyId },
      select: { id: true },
    });
    if (!faculty)
      throw new ApiError(400, t("user.primaryFacultyNotExist"), "STAFF_FACULTY_NOT_FOUND", {
        primaryFacultyId: ["Primary faculty does not exist"],
      });
  }

  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.user.update({
        where: { id },
        data: {
          email,
          name,
          primaryFacultyId: isStudent ? null : (input.primaryFacultyId ?? null),
          ...(password ? { password } : {}),
        },
      });
      await transaction.userRole.deleteMany({ where: { userId: id } });
      if (roles.length) {
        await transaction.userRole.createMany({
          data: roles.map((role) => ({ userId: id, roleId: role.id })),
        });
      }

      if (isStudent && studentCode) {
        await transaction.student.upsert({
          where: { userId: id },
          update: {
            studentCode,
            classId: input.classId ?? current.student?.classId ?? null,
          },
          create: { userId: id, studentCode, classId: input.classId ?? null },
        });
      }
    });
    await redisClient.revokeUserRefreshSessions(id);
    return findUserById(id);
  } catch (error) {
    throw mapPrismaError(error);
  }
}

export async function deleteUser(actorUserId: string, id: string) {
  if (actorUserId === id) {
    throw new ApiError(409, t("user.cannotDeleteSelf"));
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: { email: true, student: { select: { id: true } } },
  });
  if (!user) throw new ApiError(404, t("user.notFound"));
  if (user.email === "admin") throw new ApiError(400, t("user.defaultAdminCannotDelete"));
  if (user.student) {
    await deleteStudentAccount({ actorUserId, targetUserId: id });
    return;
  }
  await prisma.user.delete({ where: { id } });
  await redisClient.revokeUserRefreshSessions(id);
}

export async function deleteStudents(actorUserId: string, ids: string[]) {
  return runBulkAction(ids, async (id) => {
    await deleteStudentAccount({ actorUserId, targetUserId: id });
  });
}

export async function setStaffStatus(
  actorUserId: string,
  id: string,
  status: "ACTIVE" | "DISABLED",
) {
  if (status === "ACTIVE") throw new ApiError(400, t("user.disabledAccountCannotReactivate"));
  if (actorUserId === id) throw new ApiError(409, t("user.cannotChangeOwnStatus"));
  const staff = await prisma.user.findFirst({
    where: {
      id,
      NOT: {
        userRoles: {
          some: { role: { rolePermissions: { some: { permission: { permission: "*" } } } } },
        },
      },
    },
    select: { id: true },
  });
  if (!staff) throw new ApiError(404, t("user.staffNotFound"));
  const updated = await prisma.$transaction(async (transaction) => {
    const user = await transaction.user.update({
      where: { id },
      data: { status },
      select: publicUserSelect,
    });
    if (status === "DISABLED") {
      const resolvedAt = new Date();
      await transaction.conductScoreWarning.updateMany({
        where: { student: { userId: id }, status: "ACTIVE" },
        data: { status: "RESOLVED", resolvedAt },
      });
    }
    return user;
  });
  await redisClient.revokeUserRefreshSessions(id);
  return updated;
}

export async function setStaffStatuses(
  actorUserId: string,
  ids: string[],
  status: "ACTIVE" | "DISABLED",
) {
  return runBulkAction(ids, async (id) => {
    await setStaffStatus(actorUserId, id, status);
  });
}

function mapPrismaError(error: unknown): Error {
  const code = (error as { code?: string }).code;
  if (code === "P2002")
    return new ApiError(409, t("user.emailOrStudentCodeExists"), "USER_ALREADY_EXISTS");
  if (code === "P2003") return new ApiError(400, t("user.referencedClassNotExist"));
  if (code === "P2025") return new ApiError(404, t("user.userOrRelatedNotFound"));
  return error instanceof Error ? error : new Error("Unknown database error");
}
