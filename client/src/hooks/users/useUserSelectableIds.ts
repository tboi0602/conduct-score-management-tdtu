"use client";

import { useMemo } from "react";
import type { useUsersManagement } from "@/hooks/users/useUsersManagement";

type UsersManagementState = ReturnType<typeof useUsersManagement>;

/** Ids on the current page that may be selected for bulk actions. */
export function useUserSelectableIds(
  mode: "STUDENT" | "STAFF" | undefined,
  state: UsersManagementState,
) {
  return useMemo(() => {
    if (mode === "STUDENT" && state.canBulkDeleteStudents) {
      return state.items
        .filter(
          (user) =>
            Boolean(user.student) && user.id !== state.currentUserId && user.email !== "admin",
        )
        .map((user) => user.id);
    }
    if (mode === "STAFF" && state.canBulkManageStaff) {
      return state.items
        .filter((user) => user.id !== state.currentUserId && user.email !== "admin")
        .map((user) => user.id);
    }
    return [];
  }, [
    mode,
    state.canBulkDeleteStudents,
    state.canBulkManageStaff,
    state.currentUserId,
    state.items,
  ]);
}
