"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useConductScoreAdjustment } from "@/hooks/conduct-score/useConductScoreAdjustment";
import { useConductScoreStatus } from "@/hooks/conduct-score/useConductScoreStatus";
import { queryKeys } from "@/lib/query-keys";
import { selectDefaultSemester } from "@/lib/semester-selection";
import { conductScoreService } from "@/services/conduct-scores";
import { semesterService } from "@/services/events";

export function useConductScoreDetail(studentId: string, requestedSemesterId: string) {
  const { can } = useAdminAccess();
  const client = useQueryClient();
  const canRead = can("conduct-score.read");
  const semesters = useQuery({
    queryKey: queryKeys.conductScores.semesters,
    queryFn: semesterService.options,
    staleTime: 10 * 60_000,
    enabled: canRead && !requestedSemesterId,
  });
  const semesterId =
    requestedSemesterId || selectDefaultSemester(semesters.data?.data ?? [])?.id || "";
  const query = useQuery({
    queryKey: queryKeys.conductScores.detail(studentId, semesterId),
    queryFn: () =>
      conductScoreService.detail(studentId, semesterId).then((response) => response.data),
    enabled: canRead && Boolean(studentId && semesterId),
    staleTime: 30_000,
  });
  const isFinal = query.data?.score?.status === "FINAL";
  const canAdjust = can("conduct-score.manage") && !isFinal && Boolean(query.data);
  const canFinalize = can("conduct-score.finalize") && !isFinal && Boolean(query.data?.score);
  const canReopen = can("conduct-score.reopen") && isFinal;
  const onWritten = () =>
    Promise.all([
      // A write changes ledger entries, totals and potentially filtered list membership.
      client.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
      client.invalidateQueries({ queryKey: queryKeys.dashboardAll }),
    ]);
  const adjustment = useConductScoreAdjustment({
    studentId,
    semesterId,
    criteria: query.data?.criteriaCatalog ?? [],
    enabled: canAdjust,
    onWritten,
  });
  const status = useConductScoreStatus({
    studentId,
    semesterId,
    canFinalize,
    canReopen,
    onWritten,
  });

  // The panel stays mounted: never carry an open form or dialog over to another student.
  useEffect(() => {
    adjustment.reset();
    status.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, semesterId]);

  return {
    query,
    semesters,
    semesterId,
    adjustment,
    status,
    canAdjust,
    canFinalize,
    canReopen,
    isFinal,
    busy: adjustment.isSaving || status.isSaving,
    isLoading: !semesterId ? semesters.isPending : query.isPending,
    error: !semesterId ? semesters.error : query.error,
    retry: () => (!semesterId ? semesters.refetch() : query.refetch()),
  };
}
