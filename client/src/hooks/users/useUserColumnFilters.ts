"use client";

import { useMemo } from "react";
import type { ColumnFilterConfig } from "@/hooks/ui/useColumns";
import type { useUsersManagement } from "@/hooks/users/useUsersManagement";

type UsersManagementState = ReturnType<typeof useUsersManagement>;

/** Faculty → major → class column filters and the labels of the active ones. */
export function useUserColumnFilters(state: UsersManagementState) {
  const majorOptions = useMemo(() => {
    const faculties = state.filters.facultyId
      ? state.faculties.filter((f) => f.id === state.filters.facultyId)
      : state.faculties;
    return faculties.flatMap((f) => (f.majors ?? []).map((m) => ({ value: m.id, label: m.name })));
  }, [state.faculties, state.filters.facultyId]);

  const classOptions = useMemo(() => {
    const faculties = state.filters.facultyId
      ? state.faculties.filter((f) => f.id === state.filters.facultyId)
      : state.faculties;
    const majors = faculties.flatMap((f) => f.majors ?? []);
    const filteredMajors = state.filters.majorId
      ? majors.filter((m) => m.id === state.filters.majorId)
      : majors;
    return filteredMajors.flatMap((m) =>
      (m.classes ?? []).map((c) => ({ value: c.id, label: c.name })),
    );
  }, [state.faculties, state.filters.facultyId, state.filters.majorId]);

  const facultyFilter: ColumnFilterConfig | undefined =
    !state.scoped && state.faculties.length > 0
      ? {
          value: state.filters.facultyId ?? "",
          options: state.faculties.map((f) => ({ value: f.id, label: f.name })),
          onChange: (val) =>
            state.applyFilters({
              ...state.filters,
              facultyId: val || undefined,
              majorId: undefined,
              classId: undefined,
            }),
        }
      : undefined;
  const majorFilter: ColumnFilterConfig | undefined =
    !state.scoped && majorOptions.length > 0
      ? {
          value: state.filters.majorId ?? "",
          options: majorOptions,
          onChange: (val) =>
            state.applyFilters({
              ...state.filters,
              majorId: val || undefined,
              classId: undefined,
            }),
        }
      : undefined;
  const classFilter: ColumnFilterConfig | undefined =
    !state.scoped && classOptions.length > 0
      ? {
          value: state.filters.classId ?? "",
          options: classOptions,
          onChange: (val) =>
            state.applyFilters({
              ...state.filters,
              classId: val || undefined,
            }),
        }
      : undefined;

  const selectedFacultyLabel = state.faculties.find((f) => f.id === state.filters.facultyId)?.name;
  const selectedMajorLabel = majorOptions.find((m) => m.value === state.filters.majorId)?.label;
  const selectedClassLabel = classOptions.find((c) => c.value === state.filters.classId)?.label;
  const activeFilters = [
    ...(selectedFacultyLabel ? [{ key: "faculty", label: selectedFacultyLabel }] : []),
    ...(selectedMajorLabel ? [{ key: "major", label: selectedMajorLabel }] : []),
    ...(selectedClassLabel ? [{ key: "class", label: selectedClassLabel }] : []),
  ];

  return { facultyFilter, majorFilter, classFilter, activeFilters };
}
