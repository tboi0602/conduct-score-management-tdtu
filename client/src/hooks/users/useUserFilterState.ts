"use client";

import { useMemo } from "react";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import type { UserFilters } from "@/types/admin";

/** Search and faculty/major/class filters for the user list, kept in the URL. */
export function useUserFilterState(mode?: "STUDENT" | "STAFF") {
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const [facultyId, setFacultyId] = useUrlQueryState("facultyId");
  const [majorId, setMajorId] = useUrlQueryState("majorId");
  const [classId, setClassId] = useUrlQueryState("classId");
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const filters = useMemo<UserFilters>(
    () => ({
      ...(mode ? { userType: mode } : {}),
      ...(debouncedSearchTerm.trim().length > 2 ? { search: debouncedSearchTerm.trim() } : {}),
      ...(facultyId ? { facultyId } : {}),
      ...(majorId ? { majorId } : {}),
      ...(classId ? { classId } : {}),
    }),
    [classId, debouncedSearchTerm, facultyId, majorId, mode],
  );
  return { searchTerm, setSearchTerm, filters, setFacultyId, setMajorId, setClassId };
}
