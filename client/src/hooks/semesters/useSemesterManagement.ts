"use client";

import { useState } from "react";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useBulkAction } from "@/hooks/shared/useBulkAction";
import { useCrudManagement } from "@/hooks/shared/useCrudManagement";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { queryKeys } from "@/lib/query-keys";
import { semesterService } from "@/services/events";
import type { SemesterPayload, SemesterType } from "@/types/events";

export const SEMESTER_TYPES = ["HK1", "HK2", "HK3"] as const;

function parseSemester(form: FormData): SemesterPayload {
  return {
    year: Number(form.get("year")),
    type: String(form.get("type")) as SemesterType,
    startDate: String(form.get("startDate")),
    endDate: String(form.get("endDate")),
  };
}

const relatedKeys = [queryKeys.events.all, queryKeys.eventOptions.semesters];

export function useSemesterManagement() {
  const { t, locale } = useAdminTranslations();
  const { can } = useAdminAccess();
  const canDelete = can("semester.delete");
  const list = usePaginatedData(
    queryKeys.semesters.list(),
    (page, limit) => semesterService.list(page, limit),
    20,
    { refetchOnMount: true },
  );
  const crud = useCrudManagement({
    service: semesterService,
    parse: parseSemester,
    queryKey: queryKeys.semesters.all,
    relatedKeys,
    onChanged: (action) => {
      if (
        action === "delete" &&
        list.items.length === 1 &&
        !list.pagination.hasNextPage &&
        list.page > 1
      ) {
        list.setPage(list.page - 1);
      }
    },
  });

  const selection = usePageSelection(canDelete ? list.items.map((item) => item.id) : []);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const bulkDelete = useBulkAction({
    mutationFn: semesterService.deleteMany,
    queryKeys: [queryKeys.semesters.all, ...relatedKeys],
  });

  function openBulkDelete() {
    if (!canDelete || !selection.selectedIds.length || bulkDelete.isPending) return;
    bulkDelete.reset();
    setBulkIds(selection.selectedIds);
  }

  async function confirmBulkDelete() {
    if (!canDelete || !bulkIds.length || bulkDelete.isPending) return;
    try {
      const response = await bulkDelete.mutateAsync(bulkIds);
      const succeeded = new Set(response.data.succeededIds);
      if (
        list.page > 1 &&
        !list.pagination.hasNextPage &&
        list.items.length > 0 &&
        list.items.every(({ id }) => succeeded.has(id))
      ) {
        list.setPage(list.page - 1);
      }
      selection.clear();
      setBulkIds([]);
    } catch {
      // The mutation exposes the API error for the confirmation dialog.
    }
  }

  return {
    ...list,
    ...crud,
    t,
    locale,
    canCreate: can("semester.create"),
    canEdit: can("semester.update"),
    canDelete,
    listError: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
    actionError: crud.actionError
      ? extractServerErrorMessage(crud.actionError, crud.deleting ? t.deleteError : t.saveError)
      : null,
    selection,
    bulkIds,
    openBulkDelete,
    closeBulkDelete: () => setBulkIds([]),
    confirmBulkDelete,
    bulkPending: bulkDelete.isPending,
    bulkError: bulkDelete.error
      ? extractServerErrorMessage(bulkDelete.error, t.bulkActionError)
      : null,
  };
}
