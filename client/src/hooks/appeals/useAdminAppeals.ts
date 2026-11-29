"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { appealMessages } from "@/i18n/appeal-messages";
import { queryKeys } from "@/lib/query-keys";
import { appealService } from "@/services/appeals";
import type { AppealStatus, AttendanceAppeal } from "@/types/appeal";

export function useAdminAppealsList() {
  const [statusParam, setStatusParam] = useUrlQueryState("status", "PENDING");
  const [search, setSearch] = useUrlQueryState("search", "");
  const status = (statusParam === "ALL" ? "" : statusParam) as AppealStatus | "";
  const debounced = useDebounce(search, 500);

  const list = useQuery({
    queryKey: queryKeys.appeals.managed(status, debounced),
    queryFn: () => appealService.list(status, debounced),
  });

  return {
    list,
    search,
    status,
    setSearch,
    setStatus: (value: AppealStatus | "") => setStatusParam(value === "" ? "ALL" : value),
  };
}

export function useAppealReview({ onReviewed }: { onReviewed?: () => void } = {}) {
  const { locale, message } = useLanguage();
  const tCommon = message.common;
  const t = appealMessages[locale];
  const client = useQueryClient();
  const { execute, isLoading, error, clearError } = useApi();

  const submitReview = async (
    selected: AttendanceAppeal | null,
    decision: "APPROVED" | "REJECTED",
    note: string,
  ) => {
    if (!selected) return null;
    if (decision === "REJECTED" && !note.trim()) {
      return null;
    }
    return execute(() => appealService.review(selected.id, decision, note.trim() || undefined), {
      successMessage: decision === "APPROVED" ? t.approvedToast : t.rejectedToast,
      fallbackMessage: t.reviewError,
      onSuccess: async () => {
        onReviewed?.();
        await Promise.all([
          client.invalidateQueries({ queryKey: queryKeys.appeals.all }),
          client.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
          client.invalidateQueries({ queryKey: queryKeys.dashboardAll }),
        ]);
      },
    });
  };

  const openEvidence = async (id: string) => {
    await execute(() => appealService.evidence(id, false), {
      onSuccess: (response) => {
        window.open(response.data.url, "_blank", "noopener,noreferrer");
      },
    });
  };

  const validateRejection = (decision: "APPROVED" | "REJECTED", note: string) => {
    if (decision === "REJECTED" && !note.trim()) {
      return tCommon.rejectionReasonRequired;
    }
    return null;
  };

  return {
    submitReview,
    openEvidence,
    validateRejection,
    isReviewing: isLoading,
    reviewError: error,
    clearReviewError: clearError,
  };
}

export function useAdminAppeals() {
  const listState = useAdminAppealsList();
  const [selected, setSelected] = useState<AttendanceAppeal | null>(null);
  const [note, setNote] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const reviewState = useAppealReview({
    onReviewed: () => {
      setSelected(null);
      setNote("");
      setValidationError(null);
    },
  });

  const handleReview = async (decision: "APPROVED" | "REJECTED") => {
    const err = reviewState.validateRejection(decision, note);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    await reviewState.submitReview(selected, decision, note);
  };

  return {
    ...listState,
    selected,
    setSelected: (item: AttendanceAppeal | null) => {
      setSelected(item);
      setNote("");
      setValidationError(null);
      reviewState.clearReviewError();
    },
    note,
    setNote,
    error: validationError || reviewState.reviewError,
    isReviewing: reviewState.isReviewing,
    openEvidence: reviewState.openEvidence,
    handleReview,
  };
}
