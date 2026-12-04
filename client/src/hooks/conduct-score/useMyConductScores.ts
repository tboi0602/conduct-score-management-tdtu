"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useSemesterSelection } from "@/hooks/shared/useSemesterSelection";
import { queryKeys } from "@/lib/query-keys";
import { conductScoreService } from "@/services/conduct-scores";

export function useMyConductScore(semesterId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.conductScores.mine(semesterId),
    queryFn: () => conductScoreService.mine(semesterId).then((response) => response.data),
    enabled: enabled && Boolean(semesterId),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useMyConductScores() {
  const access = useAdminAccess();
  const canRead = access.can("conduct-score.read-own");
  const selection = useSemesterSelection("", canRead);
  const score = useMyConductScore(selection.semesterId, canRead);
  const error = access.error ?? selection.semesters.error ?? score.error;
  return {
    ...selection,
    access,
    canRead,
    score,
    error,
    retry: () =>
      access.error
        ? access.retry()
        : selection.semesters.error
          ? selection.semesters.refetch()
          : score.refetch(),
  };
}
