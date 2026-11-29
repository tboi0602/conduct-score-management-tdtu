"use client";

import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/ToastProvider";
import { useApi } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import { HttpError } from "@/services/http";
import type { AdminUser } from "@/types/admin";

/** Confirm-and-disable flow for a single user. */
export function useUserDisable(scoped: boolean, setActionError: (message: string) => void) {
  const access = useAdminAccess();
  const { t } = useAdminTranslations();
  const { showToast } = useToast();
  const { execute } = useApi();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const confirmDelete = useCallback(async () => {
    if (!deleting) return;
    if (deleting.id === access.profile?.id) {
      showToast(t.cannotDeleteSelf, "error");
      setDeleting(null);
      return;
    }
    await execute(
      () =>
        scoped
          ? adminService.setFacultyStaffStatuses([deleting.id], "DISABLED")
          : adminService.setStaffStatuses([deleting.id], "DISABLED"),
      {
        successMessage: t.userDisabled,
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
          setDeleting(null);
        },
        onError: (message, error) => {
          const resolved =
            error instanceof HttpError && error.code === "STUDENT_HAS_STAFF_ROLE"
              ? t.studentHasStaffRole
              : message;
          setActionError(resolved);
        },
      },
    );
  }, [access.profile?.id, deleting, execute, queryClient, scoped, setActionError, showToast, t]);
  return { deleting, setDeleting, confirmDelete };
}
