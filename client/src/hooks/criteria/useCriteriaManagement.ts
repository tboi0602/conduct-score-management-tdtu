"use client";

import { useEffect, useState, type FormEvent } from "react";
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

function isValidPoint(value: string) {
  return value === "" || (/^\d+$/.test(value) && Number(value) <= MAX_CRITERIA_POINTS);
}

function isValidRange(min: string, max: string) {
  return isValidPoint(min) && isValidPoint(max) && (!min || !max || Number(min) <= Number(max));
}

export function useCriteriaManagement() {
  const { t, locale } = useAdminTranslations();
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const [minPoints, setMinPoints] = useUrlQueryState("minPoints");
  const [maxPoints, setMaxPoints] = useUrlQueryState("maxPoints");
  const [minDraft, setMinDraft] = useState(minPoints);
  const [maxDraft, setMaxDraft] = useState(maxPoints);
  const [invalidDraft, setInvalidDraft] = useState(false);
  const search = useDebounce(searchTerm.trim().slice(0, 100), 500);
  const validRange = isValidRange(minPoints, maxPoints);
  const filters: CriteriaFilters = {
    search: search.length >= 3 ? search : undefined,
    minPoints: validRange && minPoints ? minPoints : undefined,
    maxPoints: validRange && maxPoints ? maxPoints : undefined,
  };

  useEffect(() => {
    setMinDraft(minPoints);
    setMaxDraft(maxPoints);
    setInvalidDraft(false);
  }, [minPoints, maxPoints]);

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

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidRange(minDraft, maxDraft)) {
      setInvalidDraft(true);
      return;
    }
    setInvalidDraft(false);
    setMinPoints(minDraft);
    setMaxPoints(maxDraft);
  }

  function clearFilters() {
    setSearchTerm("");
    setMinPoints("");
    setMaxPoints("");
    setMinDraft("");
    setMaxDraft("");
    setInvalidDraft(false);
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
    minDraft,
    maxDraft,
    setMinDraft,
    setMaxDraft,
    invalidRange: invalidDraft || !validRange,
    applyRange,
    clearFilters,
  };
}
