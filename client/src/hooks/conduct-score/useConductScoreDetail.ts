"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { queryKeys } from "@/lib/query-keys";
import { conductScoreService } from "@/services/conduct-scores";
import { eventService, semesterService } from "@/services/events";
import { conductScoreMessages } from "@/i18n";

function useConductScoreMutation<TVariables>(
  studentId: string,
  semesterId: string,
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const client = useQueryClient();
  const { locale } = useLanguage();
  const mutationMessage = conductScoreMessages[locale];
  const { showToast } = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      showToast(mutationMessage.updateSuccess);
      await Promise.all([
        client.invalidateQueries({
          queryKey: queryKeys.conductScores.detail(studentId, semesterId),
        }),
        client.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
        client.invalidateQueries({ queryKey: ["admin", "dashboard"] }),
      ]);
    },
    onError: () => showToast(mutationMessage.updateError, "error"),
  });
}

export function useConductScoreDetail(studentId: string, requestedSemesterId: string) {
  // Links without ?semesterId (e.g. from the global search) fall back to the same default
  // semester as the conduct score list: the first one returned by the API.
  const semesters = useQuery({
    queryKey: queryKeys.semesters.list({}),
    queryFn: () => semesterService.list(1, 100),
    staleTime: 10 * 60_000,
    enabled: !requestedSemesterId,
  });
  const semesterId = requestedSemesterId || semesters.data?.data[0]?.id || "";
  const query = useQuery({
    queryKey: queryKeys.conductScores.detail(studentId, semesterId),
    queryFn: () =>
      conductScoreService.detail(studentId, semesterId).then((response) => response.data),
    enabled: Boolean(studentId && semesterId),
    staleTime: 30_000,
  });
  const adjust = useConductScoreMutation(
    studentId,
    semesterId,
    (payload: { criteriaId: string; points: number; reason: string; result: string }) =>
      conductScoreService.adjust(studentId, { ...payload, semesterId }),
  );
  const finalize = useConductScoreMutation(studentId, semesterId, () =>
    conductScoreService.finalize(studentId, semesterId),
  );
  const reopen = useConductScoreMutation(studentId, semesterId, (reason: string) =>
    conductScoreService.reopen(studentId, semesterId, reason),
  );
  const criteria = useQuery({
    queryKey: queryKeys.eventOptions.criteriaPage(1),
    queryFn: () => eventService.criteria(1),
    staleTime: 10 * 60_000,
  });
  return { query, adjust, finalize, reopen, criteria };
}
