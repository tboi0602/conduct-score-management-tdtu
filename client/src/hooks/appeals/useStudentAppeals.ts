"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage, useApi } from "@/hooks/api/useApi";
import { useStudentAppealForm } from "@/hooks/appeals/useStudentAppealForm";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { appealMessages } from "@/i18n/appeal-messages";
import { queryKeys } from "@/lib/query-keys";
import { appealService } from "@/services/appeals";

export function useStudentAppeals() {
  const { locale } = useLanguage();
  const t = appealMessages[locale];
  const access = useAdminAccess();
  const canCreate = access.can("appeal.create-own");
  const canRead = access.can("appeal.read-own");
  const form = useStudentAppealForm(canCreate);
  const eligible = useQuery({
    queryKey: queryKeys.appeals.eligible,
    queryFn: () => appealService.eligible().then((value) => value.data),
    enabled: canCreate,
    staleTime: 30_000,
  });
  const history = useQuery({
    queryKey: queryKeys.appeals.mine,
    queryFn: appealService.mine,
    enabled: canRead,
    staleTime: 30_000,
  });
  const evidence = useApi();
  const evidenceInFlight = useRef(false);
  const [viewingEvidenceId, setViewingEvidenceId] = useState<string | null>(null);

  async function openEvidence(id: string) {
    if (!canRead || evidenceInFlight.current) return;
    evidenceInFlight.current = true;
    setViewingEvidenceId(id);
    await evidence.execute(() => appealService.evidence(id, true), {
      fallbackMessage: t.evidenceLoadError,
      onSuccess: ({ data }) => {
        window.open(data.url, "_blank", "noopener,noreferrer");
      },
    });
    setViewingEvidenceId(null);
    evidenceInFlight.current = false;
  }

  return {
    t,
    locale,
    canCreate,
    canRead,
    access,
    form,
    eligible,
    history,
    eligibleError: eligible.error
      ? extractServerErrorMessage(eligible.error, t.eligibleLoadError)
      : null,
    historyError: history.error
      ? extractServerErrorMessage(history.error, t.historyLoadError)
      : null,
    evidenceError: evidence.error,
    viewingEvidenceId,
    openEvidence,
  };
}
