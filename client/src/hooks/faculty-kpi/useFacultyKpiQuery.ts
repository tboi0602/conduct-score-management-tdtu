"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { facultyKpiService } from "@/services/faculty-kpi";

export function useFacultyKpiQuery(semesterId: string) {
  return useQuery({
    queryKey: queryKeys.facultyKpi.semester(semesterId),
    queryFn: () => facultyKpiService.get(semesterId),
    enabled: Boolean(semesterId),
    staleTime: 30_000,
  });
}
