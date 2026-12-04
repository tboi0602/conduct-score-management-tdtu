"use client";

import { useState } from "react";
import { useApi } from "@/hooks/api/useApi";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { conductScoreService } from "@/services/conduct-scores";

type StatusOptions = {
  studentId: string;
  semesterId: string;
  canFinalize: boolean;
  canReopen: boolean;
  onWritten: () => Promise<unknown>;
};

type StatusAction = "finalize" | "reopen";

export function useConductScoreStatus({
  studentId,
  semesterId,
  canFinalize,
  canReopen,
  onWritten,
}: StatusOptions) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const request = useApi();
  const [action, setAction] = useState<StatusAction | null>(null);
  const [reason, setReason] = useState("");
  const valid =
    action === "finalize"
      ? canFinalize
      : action === "reopen" &&
        canReopen &&
        reason.trim().length >= 5 &&
        reason.trim().length <= 500;

  function open(next: StatusAction) {
    if (request.isLoading || (next === "finalize" ? !canFinalize : !canReopen)) return;
    setReason("");
    request.clearError();
    setAction(next);
  }

  async function confirm() {
    if (!valid || request.isLoading) return;
    await request.execute(
      () =>
        action === "finalize"
          ? conductScoreService.finalize(studentId, semesterId)
          : conductScoreService.reopen(studentId, semesterId, reason.trim()),
      {
        successMessage: t.updateSuccess,
        fallbackMessage: t.updateError,
        onSuccess: async () => {
          await onWritten();
          setAction(null);
          setReason("");
        },
      },
    );
  }

  return {
    action,
    reason,
    setReason,
    open,
    reset: () => {
      setAction(null);
      request.clearError();
    },
    confirm,
    valid,
    close: () => {
      if (!request.isLoading) setAction(null);
    },
    isSaving: request.isLoading,
    error: request.error,
  };
}
