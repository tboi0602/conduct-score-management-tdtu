"use client";

import { useState, type FormEvent } from "react";
import { useApi } from "@/hooks/api/useApi";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { conductScoreService } from "@/services/conduct-scores";
import type { ConductScoreDetail } from "@/types/conduct-score";

type AdjustmentOptions = {
  studentId: string;
  semesterId: string;
  criteria: ConductScoreDetail["criteriaCatalog"];
  enabled: boolean;
  onWritten: () => Promise<unknown>;
};

export function useConductScoreAdjustment({
  studentId,
  semesterId,
  criteria,
  enabled,
  onWritten,
}: AdjustmentOptions) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const request = useApi();
  const [open, setOpen] = useState(false);
  const [criteriaId, setCriteriaId] = useState("");
  const [points, setPoints] = useState("");
  const [result, setResult] = useState("");
  const [reason, setReason] = useState("");
  const selectedCriterion = criteria.find((item) => item.id === criteriaId);
  const numericPoints = Number(points);
  const valid =
    enabled &&
    Boolean(selectedCriterion) &&
    points.trim() !== "" &&
    Number.isInteger(numericPoints) &&
    numericPoints >= -100 &&
    numericPoints <= 100 &&
    result.trim().length > 0 &&
    result.trim().length <= 100 &&
    reason.trim().length >= 5 &&
    reason.trim().length <= 500;

  function close() {
    if (request.isLoading) return;
    setOpen(false);
    request.clearError();
  }

  function openForm() {
    if (!enabled || request.isLoading) return;
    setCriteriaId("");
    setPoints("");
    setResult("");
    setReason("");
    request.clearError();
    setOpen(true);
  }

  function reset() {
    setOpen(false);
    request.clearError();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || request.isLoading) return;
    void request.execute(
      () =>
        conductScoreService.adjust(studentId, {
          semesterId,
          criteriaId,
          points: numericPoints,
          result: result.trim(),
          reason: reason.trim(),
        }),
      {
        successMessage: t.updateSuccess,
        fallbackMessage: t.updateError,
        onSuccess: async () => {
          await onWritten();
          setOpen(false);
        },
      },
    );
  }

  return {
    open,
    openForm,
    close,
    reset,
    submit,
    criteria,
    criteriaId,
    setCriteriaId: (value: string) => {
      setCriteriaId(value);
      const criterion = criteria.find((item) => item.id === value);
      setPoints(criterion ? String(criterion.defaultPoints) : "");
      request.clearError();
    },
    points,
    setPoints,
    result,
    setResult,
    reason,
    setReason,
    valid,
    isSaving: request.isLoading,
    error: request.error,
  };
}
