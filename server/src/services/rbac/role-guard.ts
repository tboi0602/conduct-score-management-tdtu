import { prisma } from "@config/prisma";
import { ApiError } from "@utils/ApiError";

export async function getActorPermissions(actorId: string): Promise<Set<string>> {
  const userRoles = await prisma.userRole.findMany({
    where: { userId: actorId, user: { status: "ACTIVE" } },
    select: {
      role: {
        select: {
          rolePermissions: { select: { permission: { select: { permission: true } } } },
        },
      },
    },
  });
  const perms = new Set<string>();
  for (const ur of userRoles) {
    for (const rp of ur.role.rolePermissions) {
      perms.add(rp.permission.permission);
    }
  }
  return perms;
}

export async function assertAssignableRoles(actorId: string, roleIds: string[]) {
  const uniqueIds = [...new Set(roleIds)];
  if (uniqueIds.length === 0) return [];
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueIds } },
    include: {
      rolePermissions: { include: { permission: { select: { permission: true } } } },
    },
  });
  if (roles.length !== uniqueIds.length) {
    throw new ApiError(400, "One or more roles do not exist");
  }
  const actorPerms = await getActorPermissions(actorId);
  if (actorPerms.has("*")) return roles;

  for (const role of roles) {
    for (const rp of role.rolePermissions) {
      const perm = rp.permission.permission;
      if (perm === "*" || !actorPerms.has(perm)) {
        throw new ApiError(403, "Cannot assign roles with permissions you do not hold");
      }
    }
  }
  return roles;
}

export async function assertAssignablePermissions(
  actorId: string,
  permissionIds: string[],
): Promise<void> {
  const uniqueIds = [...new Set(permissionIds)];
  if (uniqueIds.length === 0) return;
  const perms = await prisma.permission.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, permission: true },
  });
  if (perms.length !== uniqueIds.length) {
    throw new ApiError(400, "One or more permissions do not exist");
  }
  const actorPerms = await getActorPermissions(actorId);
  if (actorPerms.has("*")) return;

  for (const p of perms) {
    if (p.permission === "*" || !actorPerms.has(p.permission)) {
      throw new ApiError(403, "Cannot grant permissions you do not hold");
    }
  }
}

export async function listAssignableRolesForActor(actorId: string) {
  const actorPerms = await getActorPermissions(actorId);
  const roles = await prisma.role.findMany({
    include: {
      rolePermissions: { include: { permission: { select: { permission: true } } } },
    },
    orderBy: [{ code: "asc" }, { id: "asc" }],
  });
  if (actorPerms.has("*")) return roles;
  return roles.filter((role) =>
    role.rolePermissions.every(
      ({ permission }) => permission.permission !== "*" && actorPerms.has(permission.permission),
    ),
  );
}
