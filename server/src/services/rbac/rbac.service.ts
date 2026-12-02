import { prisma } from "@config/prisma";
import { assertAssignablePermissions } from "@services/rbac/role-guard";
import { ApiError } from "@utils/ApiError";
import { t } from "../../i18n";
import { createPaginationMeta, type PaginationParams } from "@utils/pagination";

const roleInclude = {
  rolePermissions: { include: { permission: true } },
  _count: { select: { userRoles: true } },
} as const;

function normalizeDescription(description: string | null | undefined): string | null | undefined {
  if (description === undefined) return undefined;
  if (description === null) return null;

  const value = description.trim();
  if (value.length > 255) {
    throw new ApiError(400, t("rbac.permissionDescriptionMax"));
  }
  return value || null;
}

export async function listPermissions(params: PaginationParams, search?: string) {
  const keyword = search?.trim();
  const where = keyword
    ? {
        OR: [
          { permission: { contains: keyword, mode: "insensitive" as const } },
          { description: { contains: keyword, mode: "insensitive" as const } },
        ],
      }
    : undefined;
  const [total, items] = await prisma.$transaction([
    prisma.permission.count({ where }),
    prisma.permission.findMany({
      where,
      orderBy: [{ permission: "asc" }, { id: "asc" }],
      skip: params.skip,
      take: params.limit,
    }),
  ]);

  return { items, pagination: createPaginationMeta(total, params) };
}

export async function updatePermission(id: string, rawDescription?: string | null) {
  const current = await prisma.permission.findUnique({ where: { id } });
  if (!current) throw new ApiError(404, "Permission not found");
  const description = normalizeDescription(rawDescription);
  return prisma.permission
    .update({
      where: { id },
      data: {
        ...(description !== undefined ? { description } : {}),
      },
    })
    .catch(mapNotFoundOrConflict);
}

export async function listRoles(params: PaginationParams, search?: string, actorId?: string) {
  const keyword = search?.trim();
  const hasWildcard = actorId
    ? Boolean(
        await prisma.userRole.findFirst({
          where: {
            userId: actorId,
            user: { status: "ACTIVE" },
            role: { rolePermissions: { some: { permission: { permission: "*" } } } },
          },
          select: { userId: true },
        }),
      )
    : false;
  const conditions = [
    ...(keyword
      ? [
          {
            OR: [
              { code: { contains: keyword, mode: "insensitive" as const } },
              { displayName: { contains: keyword, mode: "insensitive" as const } },
            ],
          },
        ]
      : []),
    ...(!hasWildcard ? [{ rolePermissions: { none: { permission: { permission: "*" } } } }] : []),
  ];
  const where = conditions.length > 0 ? { AND: conditions } : undefined;
  const [total, items] = await prisma.$transaction([
    prisma.role.count({ where }),
    prisma.role.findMany({
      where,
      include: roleInclude,
      orderBy: [{ code: "asc" }, { id: "asc" }],
      skip: params.skip,
      take: params.limit,
    }),
  ]);

  return {
    // Chỉ vai trò quản trị (có quyền `*`) được bảo vệ; vai trò khác do người dùng cấu hình.
    items: items.map((role) => ({ ...role, isSystem: grantsWildcard(role) })),
    pagination: createPaginationMeta(total, params),
  };
}

function grantsWildcard(role: { rolePermissions: { permission: { permission: string } }[] }) {
  return role.rolePermissions.some(({ permission }) => permission.permission === "*");
}

async function assertPermissionIds(permissionIds: string[]): Promise<void> {
  const count = await prisma.permission.count({ where: { id: { in: permissionIds } } });
  if (count !== new Set(permissionIds).size) throw new ApiError(400, t("rbac.permissionsNotExist"));
}

const ROLE_CODE_REGEX = /^[A-Z][A-Z0-9_]*$/;

export async function createRole(
  code: string,
  permissionIds: string[],
  displayName?: string | null,
  actorId?: string,
) {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) throw new ApiError(400, t("rbac.roleCodeRequired"));
  if (!ROLE_CODE_REGEX.test(normalizedCode)) {
    throw new ApiError(
      400,
      "Role code must contain only uppercase letters, numbers, and underscores",
    );
  }
  if (permissionIds.length) await assertPermissionIds(permissionIds);
  if (actorId) await assertAssignablePermissions(actorId, permissionIds);
  return prisma.role
    .create({
      data: {
        code: normalizedCode,
        displayName: displayName?.trim() || null,
        rolePermissions: {
          create: [...new Set(permissionIds)].map((permissionId) => ({ permissionId })),
        },
      },
      include: roleInclude,
    })
    .catch(mapNotFoundOrConflict);
}

export async function updateRole(
  id: string,
  code: string,
  permissionIds: string[],
  displayName?: string | null,
  actorId?: string,
) {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) throw new ApiError(400, t("rbac.roleCodeRequired"));
  if (!ROLE_CODE_REGEX.test(normalizedCode)) {
    throw new ApiError(
      400,
      "Role code must contain only uppercase letters, numbers, and underscores",
    );
  }
  const existing = await prisma.role.findUnique({
    where: { id },
    select: { code: true, ...roleInclude },
  });
  if (!existing) throw new ApiError(404, t("rbac.resourceNotFound"));
  if (grantsWildcard(existing) && existing.code !== normalizedCode) {
    throw new ApiError(403, t("rbac.systemRoleCannotRename"));
  }
  if (permissionIds.length) await assertPermissionIds(permissionIds);
  if (actorId) {
    // Permissions the role already has may be kept; only newly granted ones are checked.
    const currentPermissionIds = new Set(
      (
        await prisma.rolePermission.findMany({
          where: { roleId: id },
          select: { permissionId: true },
        })
      ).map(({ permissionId }) => permissionId),
    );
    await assertAssignablePermissions(
      actorId,
      permissionIds.filter((permissionId) => !currentPermissionIds.has(permissionId)),
    );
  }
  const wildcardPerm = await prisma.permission.findUnique({
    where: { permission: "*" },
    select: { id: true },
  });
  if (wildcardPerm && !permissionIds.includes(wildcardPerm.id)) {
    const otherWildcardRoles = await prisma.rolePermission.count({
      where: { permissionId: wildcardPerm.id, roleId: { not: id } },
    });
    if (otherWildcardRoles === 0) {
      throw new ApiError(400, t("rbac.cannotRemoveLastWildcard"));
    }
  }
  return prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: id } });
    return tx.role
      .update({
        where: { id },
        data: {
          code: normalizedCode,
          ...(displayName !== undefined ? { displayName: displayName?.trim() || null } : {}),
          rolePermissions: {
            create: [...new Set(permissionIds)].map((permissionId) => ({ permissionId })),
          },
        },
        include: roleInclude,
      })
      .catch(mapNotFoundOrConflict);
  });
}

export async function deleteRole(id: string) {
  const existing = await prisma.role.findUnique({ where: { id }, include: roleInclude });
  if (!existing) throw new ApiError(404, t("rbac.resourceNotFound"));
  if (grantsWildcard(existing)) {
    throw new ApiError(403, t("rbac.systemRoleCannotDelete"));
  }
  await prisma.role.delete({ where: { id } }).catch(mapNotFoundOrConflict);
}

function mapNotFoundOrConflict(error: { code?: string }): never {
  if (error.code === "P2025") throw new ApiError(404, t("rbac.resourceNotFound"));
  if (error.code === "P2002") throw new ApiError(409, t("rbac.nameAlreadyExists"));
  throw error;
}
