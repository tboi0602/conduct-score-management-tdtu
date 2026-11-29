"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import type { AdminUser, UserFilters } from "@/types/admin";

const MIN_SEARCH_LENGTH = 2;
const RESULT_LIMIT = 6;
const SEARCH_DELAY_MS = 300;

export type QuickSearchStudent = AdminUser & { student: NonNullable<AdminUser["student"]> };

/** Looks up students by name, email or student code for the admin global search. */
export function useStudentQuickSearch(term: string, enabled: boolean) {
  const access = useAdminAccess();
  const canReadAllUsers = access.can("user.read");
  const canSearch = canReadAllUsers || access.can("student.read");
  const scoped = !canReadAllUsers && canSearch;

  const trimmedTerm = term.trim();
  const debouncedTerm = useDebounce(trimmedTerm, SEARCH_DELAY_MS);
  const searchable = enabled && canSearch && trimmedTerm.length >= MIN_SEARCH_LENGTH;
  const active = searchable && debouncedTerm.length >= MIN_SEARCH_LENGTH;

  const filters = useMemo<UserFilters>(
    () => ({ userType: "STUDENT", search: debouncedTerm }),
    [debouncedTerm],
  );

  const query = useQuery({
    queryKey: queryKeys.users.quickSearch(filters, scoped),
    queryFn: () =>
      scoped
        ? adminService.listFacultyUsers(1, RESULT_LIMIT, filters)
        : adminService.listUsers(1, RESULT_LIMIT, filters),
    enabled: active,
    staleTime: 30_000,
  });

  const students = useMemo<QuickSearchStudent[]>(
    () =>
      active
        ? (query.data?.data ?? []).filter((user): user is QuickSearchStudent =>
            Boolean(user.student),
          )
        : [],
    [active, query.data],
  );

  return {
    canSearch,
    students,
    isSearching: searchable && (debouncedTerm !== trimmedTerm || query.isFetching),
  };
}
