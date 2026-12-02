"use client";

import { useState } from "react";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useBulkAction } from "@/hooks/shared/useBulkAction";
import { useCrudManagement } from "@/hooks/shared/useCrudManagement";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { organizerMessages } from "@/i18n";
import { queryKeys } from "@/lib/query-keys";
import { organizerService } from "@/services/events";
import type { OrganizerFilters, OrganizerPayload } from "@/types/events";

const relatedKeys = [queryKeys.events.all, queryKeys.eventOptions.organizers];

export function useOrganizerManagement() {
  const { t, locale } = useAdminTranslations();
  const copy = organizerMessages[locale];
  const { can } = useAdminAccess();
  const canDelete = can("organizer.delete");
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const [type, setType] = useUrlQueryState("type");
  const clubsOnly = type === "CLUB";
  const search = useDebounce(searchTerm.trim().slice(0, 100), 500);
  const filters: OrganizerFilters = {
    search: search.length >= 3 ? search : undefined,
    type: clubsOnly ? "CLUB" : undefined,
  };
  const list = usePaginatedData(
    queryKeys.organizers.list(filters),
    (page, limit) => organizerService.list(page, limit, filters),
    20,
    { refetchOnMount: true },
  );
  const crud = useCrudManagement({
    service: organizerService,
    parse: (form): OrganizerPayload => {
      const code = String(form.get("code") ?? "").trim();
      const name = String(form.get("name") ?? "").trim();
      if (!code || !name) throw new Error(copy.requiredFields);
      return { code, name, facultyId: String(form.get("facultyId") ?? "") || null };
    },
    queryKey: queryKeys.organizers.all,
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
  const selectableIds = canDelete
    ? list.items.filter(({ type }) => type === "CLUB").map(({ id }) => id)
    : [];
  const selectableSet = new Set(selectableIds);
  const selection = usePageSelection(selectableIds);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const bulkDelete = useBulkAction({
    mutationFn: organizerService.deleteMany,
    queryKeys: [queryKeys.organizers.all, ...relatedKeys],
  });

  function openBulkDelete() {
    const ids = selection.selectedIds.filter((id) => selectableSet.has(id));
    if (!ids.length || list.isFetching || bulkDelete.isPending) return;
    bulkDelete.reset();
    setBulkIds(ids);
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
      // The shared mutation reports the error and leaves the dialog available for retry.
    }
  }

  return {
    ...list,
    ...crud,
    t,
    copy,
    canCreate: can("organizer.create"),
    canEdit: can("organizer.update"),
    canDelete,
    clubsOnly,
    toggleClubsOnly: () => {
      selection.clear();
      list.setPage(1);
      setType(clubsOnly ? "" : "CLUB");
    },
    searchTerm,
    setSearchTerm: (value: string) => setSearchTerm(value.slice(0, 100)),
    clearSearch: () => {
      setSearchTerm("");
      list.setPage(1);
    },
    listError: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
    actionError: crud.actionError
      ? extractServerErrorMessage(crud.actionError, crud.deleting ? t.deleteError : t.saveError)
      : null,
    selectableSet,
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
