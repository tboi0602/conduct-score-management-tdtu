"use client";

import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useCrudManagement } from "@/hooks/shared/useCrudManagement";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { criteriaPayload, FormValidationError } from "@/lib/event-form";
import { queryKeys } from "@/lib/query-keys";
import { criteriaService } from "@/services/events";
import type { CriteriaFilters } from "@/types/events";

export const MAX_CRITERIA_POINTS = 2147483647;

export function useCriteriaManagement() {
  const { t, locale } = useAdminTranslations();
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const search = useDebounce(searchTerm.trim().slice(0, 100), 500);
  const filters: CriteriaFilters = { search: search.length >= 3 ? search : undefined };

  const list = usePaginatedData(
    queryKeys.criteria.list(filters),
    (page, limit) => criteriaService.list(page, limit, filters),
    20,
    { refetchOnMount: true },
  );

  const crud = useCrudManagement({
    service: criteriaService,
    parse: (form) => {
      try {
        return criteriaPayload(form);
      } catch (error) {
        if (error instanceof FormValidationError) throw new Error(t[error.key]);
        throw error;
      }
    },
    queryKey: queryKeys.criteria.all,
    relatedKeys: [queryKeys.events.all, queryKeys.eventOptions.criteria],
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

  function clearFilters() {
    setSearchTerm("");
    list.setPage(1);
  }

  return {
    ...list,
    ...crud,
    t,
    locale,
    filters,
    listError: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
    actionError: crud.actionError
      ? extractServerErrorMessage(crud.actionError, crud.deleting ? t.deleteError : t.saveError)
      : null,
    searchTerm,
    setSearchTerm: (value: string) => setSearchTerm(value.slice(0, 100)),
    clearFilters,
  };
}
