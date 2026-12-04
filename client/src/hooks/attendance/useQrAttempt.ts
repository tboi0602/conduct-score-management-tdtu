"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage, useApi } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useLifecycleClock } from "@/hooks/shared/useLifecycleClock";
import { studentEventMessages } from "@/i18n/student-event-messages";
import {
  attendanceFailureStore,
  failureCategoryForRejection,
} from "@/lib/attendance-failure-store";
import { queryKeys } from "@/lib/query-keys";
import { attendanceService } from "@/services/attendance";
import type { AttendanceFailureDraft } from "@/types/attendance-failure";

type AttemptHistory = {
  failures: AttendanceFailureDraft[];
  boundaries: number[];
  reconciliationError: string | null;
};

export function useQrAttempt() {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const access = useAdminAccess();
  const canScan = access.can("attendance.create");
  const userId = access.profile?.id ?? "";
  const client = useQueryClient();
  const action = useApi();
  const inFlight = useRef(false);
  const [deleting, setDeleting] = useState<AttendanceFailureDraft | null>(null);
  const queryKey = queryKeys.attendance.qrAttempts(userId);
  const history = useQuery({
    queryKey,
    enabled: canScan && Boolean(userId),
    networkMode: "always",
    staleTime: 30_000,
    refetchOnMount: true,
    refetchOnReconnect: "always",
    queryFn: async ({ signal }): Promise<AttemptHistory> => {
      const drafts = await attendanceFailureStore.listForUser(userId).catch(() => {
        throw new Error(t.scannerFailuresLoadError);
      });
      signal.throwIfAborted();
      const now = Date.now();
      const failures: AttendanceFailureDraft[] = [];
      const boundaries: number[] = [];
      let reconciliationError: string | null = null;
      for (const draft of drafts) {
        signal.throwIfAborted();
        const end = new Date(draft.eventEnd).getTime();
        if (!Number.isFinite(end)) continue;
        const expiry = end + 7 * 24 * 60 * 60 * 1000;
        if (now > expiry) {
          await attendanceFailureStore.remove(draft.clientAttemptId);
          continue;
        }
        boundaries.push(expiry + 1);
        if (now <= end) {
          boundaries.push(end + 1);
          continue;
        }
        try {
          const { data } = await attendanceService.myAttempt(draft.clientAttemptId);
          signal.throwIfAborted();
          const request = data.request;
          if (
            request?.status === "ACCEPTED" ||
            request?.rejectionReason === "ATTENDANCE_ALREADY_RECORDED"
          ) {
            await attendanceFailureStore.remove(draft.clientAttemptId);
            continue;
          }
          if (request?.status === "PENDING") continue;
          const reconciled: AttendanceFailureDraft = {
            ...draft,
            requestId: request?.id ?? draft.requestId,
            failureCategory: request
              ? failureCategoryForRejection(request.rejectionReason)
              : draft.failureCategory,
            status: "FAILED",
          };
          await attendanceFailureStore.put(reconciled);
          failures.push(reconciled);
        } catch (error) {
          signal.throwIfAborted();
          reconciliationError ??= extractServerErrorMessage(error, t.scannerFailuresLoadError);
          if (draft.status === "FAILED") failures.push(draft);
        }
      }
      return {
        failures: failures.sort((a, b) => b.failedAt.localeCompare(a.failedAt)),
        boundaries,
        reconciliationError,
      };
    },
  });
  const now = useLifecycleClock(history.data?.boundaries ?? []);
  const nextBoundary = history.data?.boundaries.length
    ? Math.min(...history.data.boundaries)
    : null;
  const refresh = history.refetch;
  useEffect(() => {
    if (canScan && nextBoundary !== null && now >= nextBoundary) void refresh();
  }, [canScan, nextBoundary, now, refresh]);

  async function confirmDelete() {
    if (!deleting || deleting.userId !== userId || inFlight.current) return;
    inFlight.current = true;
    await action.execute(
      async () => {
        // Stop a reconciliation that could otherwise restore the record after deletion.
        await client.cancelQueries({ queryKey });
        await attendanceFailureStore.remove(deleting.clientAttemptId).catch(() => {
          throw new Error(t.scannerDeleteError);
        });
        return deleting.clientAttemptId;
      },
      {
        fallbackMessage: t.scannerDeleteError,
        onSuccess: (id) => {
          client.setQueryData<AttemptHistory>(queryKey, (current) =>
            current
              ? {
                  ...current,
                  failures: current.failures.filter((item) => item.clientAttemptId !== id),
                }
              : current,
          );
          setDeleting(null);
        },
      },
    );
    inFlight.current = false;
  }

  return {
    t,
    locale,
    access,
    canScan,
    failures: history.data?.failures ?? [],
    isLoading: history.isPending,
    isFetching: history.isFetching,
    loadError: history.error
      ? extractServerErrorMessage(history.error, t.scannerFailuresLoadError)
      : history.data?.reconciliationError,
    retry: history.refetch,
    deleting,
    isDeleting: action.isLoading,
    deleteError: action.error,
    openDelete: (failure: AttendanceFailureDraft) => {
      if (inFlight.current || failure.userId !== userId) return;
      action.clearError();
      setDeleting(failure);
    },
    closeDelete: () => {
      if (inFlight.current) return;
      action.clearError();
      setDeleting(null);
    },
    confirmDelete: () => void confirmDelete(),
  };
}
