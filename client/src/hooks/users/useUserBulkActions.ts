"use client";

import { useBulkAction } from "@/hooks/shared/useBulkAction";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";

/** Bulk delete for students and bulk disable for staff, scoped to the actor's faculty if needed. */
export function useUserBulkActions(scoped: boolean) {
  const bulkDeleteStudents = useBulkAction({
    mutationFn: scoped ? adminService.deleteFacultyStudents : adminService.deleteStudents,
    queryKeys: [queryKeys.users.all],
  });
  const bulkDisableStaff = useBulkAction({
    mutationFn: (ids) =>
      (scoped ? adminService.setFacultyStaffStatuses : adminService.setStaffStatuses)(
        ids,
        "DISABLED",
      ),
    queryKeys: [queryKeys.users.all, queryKeys.auth.me],
  });
  return { bulkDeleteStudents, bulkDisableStaff };
}
