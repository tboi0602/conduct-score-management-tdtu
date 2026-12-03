"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";

import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useSemesterSelection } from "@/hooks/shared/useSemesterSelection";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import type { ScoreGapFilters } from "@/types/score-gap";

const MIN_SEARCH_LENGTH = 3;
const MAX_WITHIN = 100;
const SELECTED_KEYS = [
  "facultyId",
  "majorId",
  "classId",
  "ranking",
  "target",
  "criteriaId",
] as const;

type Selected = Omit<ScoreGapFilters, "semesterId" | "search" | "within">;

export function useScoreGapFilters() {
  // The faculty KPI card links here with `semesterId` and `facultyId` in the URL. Read them from
  // the router: during client navigation `window.location` still holds the previous page.
  const fromUrl = useSearchParams();
  const semester = useSemesterSelection(fromUrl.get("semesterId") ?? "");
  const { can, profile } = useAdminAccess();
  const [selected, setSelected] = useState<Selected>(() =>
    Object.fromEntries(SELECTED_KEYS.map((key) => [key, fromUrl.get(key) ?? undefined])),
  );
  const [searchTerm, setSearchTerm] = useState(() => fromUrl.get("search") ?? "");
  const [within, setWithin] = useState(() => fromUrl.get("within") ?? "");
  const search = useDebounce(searchTerm.trim(), 500);
  const debouncedWithin = useDebounce(within, 500);
  const academic = useQuery({
    queryKey: queryKeys.academic.options,
    queryFn: adminService.getAcademicOptions,
    staleTime: 60 * 60_000,
  });

  // Display only: the server enforces the faculty scope.
  const canFilterAllFaculties = can("event.manage-any-unit");
  const facultyId = canFilterAllFaculties ? selected.facultyId : profile?.effectiveFaculty?.id;
  const faculties = academic.data?.data ?? [];
  const majors = faculties.find((faculty) => faculty.id === facultyId)?.majors ?? [];
  const classes = majors.find((major) => major.id === selected.majorId)?.classes ?? [];
  const withinValue =
    selected.target && /^\d+$/.test(debouncedWithin) && Number(debouncedWithin) <= MAX_WITHIN
      ? Number(debouncedWithin)
      : undefined;

  const filters: ScoreGapFilters = {
    ...selected,
    semesterId: semester.semesterId,
    search: search.length >= MIN_SEARCH_LENGTH ? search : undefined,
    within: withinValue,
  };

  // Keep the address bar in step with the filters. It also runs when only the tab changes, so a
  // sidebar switch does not drop them. Parameters owned elsewhere are left untouched.
  const urlKey = fromUrl.toString();
  const query = JSON.stringify({
    ...Object.fromEntries(SELECTED_KEYS.map((key) => [key, selected[key] ?? ""])),
    semesterId: semester.semesterId,
    search: searchTerm.trim(),
    within,
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    Object.entries(JSON.parse(query) as Record<string, string>).forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    });
    if (url.search !== window.location.search) {
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, [query, urlKey]);

  const update = (patch: Selected) => setSelected((current) => ({ ...current, ...patch }));

  const clear = () => {
    setSelected({});
    setSearchTerm("");
    setWithin("");
  };

  return {
    ...semester,
    clear,
    filters,
    selected,
    update,
    searchTerm,
    setSearchTerm,
    within,
    setWithin,
    canFilterAllFaculties,
    faculties,
    majors,
    classes,
  };
}

export type ScoreGapFilterState = ReturnType<typeof useScoreGapFilters>;
