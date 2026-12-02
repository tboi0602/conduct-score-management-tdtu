"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { queryKeys } from "@/lib/query-keys";
import { selectDefaultSemester } from "@/lib/semester-selection";
import { adminService } from "@/services/admin";
import { semesterService } from "@/services/events";
import type { ConductScoreFilters } from "@/types/conduct-score";

export const CONDUCT_SCORE_RANKINGS = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"] as const;

export function useConductScoreFilters() {
  const access = useAdminAccess();
  const [search, setSearch] = useUrlQueryState("search");
  const [requestedSemester, setSemester] = useUrlQueryState("semesterId");
  const [faculty, setFaculty] = useUrlQueryState("facultyId");
  const [major, setMajor] = useUrlQueryState("majorId");
  const [classId, setClassId] = useUrlQueryState("classId");
  const [status, setStatus] = useUrlQueryState("status");
  const [ranking, setRanking] = useUrlQueryState("ranking");
  const debouncedSearch = useDebounce(search.trim(), 500);
  const semesters = useQuery({
    queryKey: queryKeys.conductScores.semesters,
    queryFn: semesterService.options,
    staleTime: 10 * 60_000,
  });
  const academicOptions = useQuery({
    queryKey: queryKeys.academic.options,
    queryFn: adminService.getAcademicOptions,
    staleTime: 60 * 60_000,
  });
  const semesterId =
    requestedSemester || selectDefaultSemester(semesters.data?.data ?? [])?.id || "";
  const canFilterAllFaculties = access.can("*");
  const facultyId = canFilterAllFaculties ? faculty : (access.profile?.effectiveFaculty?.id ?? "");
  const faculties = academicOptions.data?.data ?? [];
  const majors = faculties.find((item) => item.id === facultyId)?.majors ?? [];
  const classes = majors.find((item) => item.id === major)?.classes ?? [];
  const filters = useMemo<ConductScoreFilters>(
    () => ({
      semesterId,
      search: debouncedSearch.length >= 3 ? debouncedSearch : undefined,
      facultyId: facultyId || undefined,
      majorId: major || undefined,
      classId: classId || undefined,
      status: status === "DRAFT" || status === "FINAL" ? status : undefined,
      ranking: CONDUCT_SCORE_RANKINGS.find((item) => item === ranking),
    }),
    [semesterId, debouncedSearch, facultyId, major, classId, status, ranking],
  );

  return {
    filters,
    search,
    setSearch,
    setSemester,
    setFaculty: (value: string) => {
      setFaculty(value);
      setMajor("");
      setClassId("");
    },
    setMajor: (value: string) => {
      setMajor(value);
      setClassId("");
    },
    setClassId,
    setStatus,
    setRanking,
    semesters,
    academicOptions,
    faculties,
    majors,
    classes,
    canFilterAllFaculties,
    ready: !access.isLoading && !semesters.isPending && Boolean(semesterId),
    clearFilters: () => {
      setSearch("");
      setFaculty("");
      setMajor("");
      setClassId("");
      setStatus("");
      setRanking("");
    },
  };
}
