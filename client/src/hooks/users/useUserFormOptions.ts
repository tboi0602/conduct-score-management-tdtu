"use client";

import { useQuery } from "@tanstack/react-query";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import type { Faculty, Role } from "@/types/admin";

/** Roles and academic options used by the user form and the list filters. */
export function useUserFormOptions(scoped: boolean) {
  const access = useAdminAccess();
  const rolesQuery = useQuery({
    queryKey: [...queryKeys.roles.all, "options", scoped],
    queryFn: () => (scoped ? adminService.listAssignableRoles() : adminService.listRoles(1, 100)),
    enabled:
      !scoped ||
      access.can("user.assign-role") ||
      access.can("student.create") ||
      access.can("role.read"),
    staleTime: 10 * 60 * 1000,
  });
  const academicQuery = useQuery({
    queryKey: queryKeys.academic.options,
    queryFn: () => adminService.getAcademicOptions(),
    staleTime: 60 * 60 * 1000,
  });
  const roles: Role[] = rolesQuery.data?.data ?? [];
  const faculties: Faculty[] = academicQuery.data?.data ?? [];
  return { roles, faculties };
}
