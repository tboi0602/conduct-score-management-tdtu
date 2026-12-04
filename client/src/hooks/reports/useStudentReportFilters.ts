"use client";

import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import type { StudentReportFilter } from "@/types/admin";

export function useStudentReportFilters() {
  const [semesterId, setSemesterId] = useUrlQueryState("semesterId");
  const [facultyId, setFacultyId] = useUrlQueryState("facultyId");
  const [majorId, setMajorId] = useUrlQueryState("majorId");
  const [classId, setClassId] = useUrlQueryState("classId");
  const [ranking, setRanking] = useUrlQueryState("ranking");
  const [search, setSearch] = useUrlQueryState("search");
  const debouncedSearch = useDebounce(search.trim(), 500);
  const effectiveSearch = debouncedSearch.length >= 3 ? debouncedSearch : "";
  const filters: StudentReportFilter = {
    semesterId: semesterId || undefined,
    facultyId: facultyId || undefined,
    majorId: majorId || undefined,
    classId: classId || undefined,
    ranking: ranking || undefined,
    search: effectiveSearch || undefined,
  };

  return {
    filters,
    search,
    setSearch,
    searchPending: search.trim() !== debouncedSearch,
    searchHint: search.trim().length > 0 && search.trim().length < 3,
    setSemesterId,
    setFacultyId: (value: string) => {
      setFacultyId(value);
      setMajorId("");
      setClassId("");
    },
    setMajorId: (value: string) => {
      setMajorId(value);
      setClassId("");
    },
    setClassId,
    setRanking,
    clearFilters: () => {
      setFacultyId("");
      setMajorId("");
      setClassId("");
      setRanking("");
      setSearch("");
    },
  };
}
