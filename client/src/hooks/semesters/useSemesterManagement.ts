"use client";

import { useEffect, useState, type FormEvent } from "react";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useBulkAction } from "@/hooks/shared/useBulkAction";
import { useCrudManagement } from "@/hooks/shared/useCrudManagement";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { queryKeys } from "@/lib/query-keys";
import { semesterService } from "@/services/events";
import type { SemesterFilters, SemesterPayload, SemesterType } from "@/types/events";

export const SEMESTER_TYPES = ["HK1", "HK2", "HK3"] as const;

function parseType(value: string): SemesterType | undefined {
  return SEMESTER_TYPES.find((type) => type === value);
}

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
  const [year, setYear] = useUrlQueryState("year");
  const [type, setType] = useUrlQueryState("type");
  const [yearDraft, setYearDraft] = useState(year);
  const [typeDraft, setTypeDraft] = useState(parseType(type) ?? "");

  useEffect(() => {
    setYearDraft(year);
    setTypeDraft(parseType(type) ?? "");
  }, [year, type]);

  const filters: SemesterFilters = {
    year: /^\d{4}$/.test(year) && Number(year) >= 2000 && Number(year) <= 2100 ? year : undefined,
    type: parseType(type),
  };
  const list = usePaginatedData(
    queryKeys.semesters.list(filters),
    (page, limit) => semesterService.list(page, limit, filters),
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

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setYear(yearDraft ? String(Number(yearDraft)) : "");
    setType(typeDraft);
  }

  function clearFilters() {
    setYear("");
    setType("");
    setYearDraft("");
    setTypeDraft("");
    list.setPage(1);
  }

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
    filters,
    yearDraft,
    setYearDraft,
    typeDraft,
    setTypeDraft: (value: string) => setTypeDraft(parseType(value) ?? ""),
    applyFilters,
    clearFilters,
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
