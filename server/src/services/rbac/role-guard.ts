import { prisma } from "@config/prisma";
import { ApiError } from "@utils/ApiError";

const roleWithPermissions = {
  rolePermissions: { include: { permission: { select: { permission: true } } } },
} as const;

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

const ASSIGN_ROLE_PERMISSION = "user.assign-role";

export type AssignRolesContext = {
  /** Roles the target already holds; keeping them is not an escalation. */
  currentRoleIds?: string[];
};

/**
 * Validates that every role exists and that the actor may grant it:
 * - an actor holding `*` may assign any role;
 * - nobody else may add a role containing `*`;
 * - an actor holding `user.assign-role` may assign any other role;
 * - otherwise a newly added role's permissions must be a subset of the actor's permissions.
 */
export async function assertAssignableRoles(
  actorId: string,
  roleIds: string[],
  context: AssignRolesContext = {},
) {
  const uniqueIds = [...new Set(roleIds)];
  if (uniqueIds.length === 0) return [];
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueIds } },
    include: roleWithPermissions,
  });
  if (roles.length !== uniqueIds.length) {
    throw new ApiError(400, "One or more roles do not exist");
  }
  const actorPerms = await getActorPermissions(actorId);
  if (actorPerms.has("*")) return roles;

  const kept = new Set(context.currentRoleIds ?? []);
  for (const role of roles) {
    if (kept.has(role.id)) continue;
    const hasWildcard = role.rolePermissions.some(
      ({ permission }) => permission.permission === "*",
    );
    if (hasWildcard) {
      throw new ApiError(403, "Cannot assign a role with wildcard (*) permission");
    }
    if (actorPerms.has(ASSIGN_ROLE_PERMISSION)) continue;
    const exceeds = role.rolePermissions.some(
      ({ permission }) => !actorPerms.has(permission.permission),
    );
    if (exceeds) {
      throw new ApiError(403, "Cannot assign roles with permissions you do not hold");
    }
  }
  return roles;
}

/** Rejects permission grants the actor does not hold itself (used by role create/update). */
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
    include: roleWithPermissions,
    orderBy: [{ code: "asc" }, { id: "asc" }],
  });
  if (actorPerms.has("*")) return roles;
  const canAssignAnyRole = actorPerms.has(ASSIGN_ROLE_PERMISSION);
  return roles.filter((role) =>
    role.rolePermissions.every(
      ({ permission }) =>
        permission.permission !== "*" &&
        (canAssignAnyRole || actorPerms.has(permission.permission)),
    ),
  );
}
