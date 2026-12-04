"use client";

import { useDebounce } from "@/hooks/shared/useDebounce";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { queryKeys } from "@/lib/query-keys";
import { eventService } from "@/services/events";

export function useAttendanceEvents() {
  const [search, setSearch] = useUrlQueryState("search");
  const debouncedSearch = useDebounce(search.trim().slice(0, 100), 500);
  const effectiveSearch = debouncedSearch.length >= 3 ? debouncedSearch : "";
  const list = usePaginatedData(
    queryKeys.attendance.events(effectiveSearch),
    (page, limit) => eventService.list(page, limit, { status: "ONGOING", search: effectiveSearch }),
    12,
    { staleTime: 15_000 },
  );

  return { ...list, search, setSearch };
}
