"use client";

import { Trash2, UserX } from "lucide-react";
import { useState } from "react";
import { BulkActionBar } from "@/components/admin/BulkActionBar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { useUsersManagement } from "@/hooks/users/useUsersManagement";

// Accounts are disable-only: a disabled account cannot be reactivated, so there is no bulk activate.
type BulkAction = "delete" | "disable";

type UsersBulkActionsProps = {
  mode?: "STUDENT" | "STAFF";
  state: ReturnType<typeof useUsersManagement>;
  selection: ReturnType<typeof usePageSelection>;
};

export function UsersBulkActions({ mode, state, selection }: UsersBulkActionsProps) {
  const { t } = useAdminTranslations();
  const [bulkAction, setBulkAction] = useState<BulkAction | null>(null);
  const bulkPending = state.bulkDeleteStudents.isPending || state.bulkDisableStaff.isPending;

  const confirmBulkAction = async () => {
    if (!bulkAction) return;
    try {
      const itemCount = state.items.length;
      let deletedCount = 0;
      if (bulkAction === "delete") {
        const response = await state.bulkDeleteStudents.mutateAsync(selection.selectedIds);
        deletedCount = response.data.succeededIds.length;
      } else {
        await state.bulkDisableStaff.mutateAsync(selection.selectedIds);
      }
      if (deletedCount >= itemCount && !state.pagination.hasNextPage && state.page > 1) {
        state.setPage(state.page - 1);
      }
      selection.clear();
      setBulkAction(null);
    } catch {
      // The shared mutation reports a localized error and keeps the dialog open.
    }
  };

  return (
    <>
      <BulkActionBar count={selection.selectedIds.length} onClear={selection.clear}>
        {mode === "STUDENT" ? (
          <Button variant="danger" onClick={() => setBulkAction("delete")}>
            <Trash2 size={16} /> {t.deleteSelected}
          </Button>
        ) : null}
        {mode === "STAFF" ? (
          <Button variant="danger" onClick={() => setBulkAction("disable")}>
            <UserX size={16} /> {t.disableSelected}
          </Button>
        ) : null}
      </BulkActionBar>
      <ConfirmDialog
        open={Boolean(bulkAction)}
        onClose={() => setBulkAction(null)}
        onConfirm={() => void confirmBulkAction()}
        title={bulkAction === "disable" ? t.confirmDisableSelected : t.confirmDeleteSelected}
        subject={t.selectedCount.replace("{count}", String(selection.selectedIds.length))}
        description={
          bulkAction === "delete"
            ? t.confirmDeleteSelectedDescription
            : t.confirmStaffStatusDescription
        }
        pending={bulkPending}
        confirmLabel={bulkAction === "disable" ? t.disableSelected : t.deleteSelected}
      />
    </>
  );
}
