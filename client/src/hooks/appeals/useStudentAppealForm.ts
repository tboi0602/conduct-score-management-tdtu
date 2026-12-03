"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { appealMessages } from "@/i18n/appeal-messages";
import { prependCachedEntity } from "@/lib/admin-query-cache";
import { attendanceFailureStore } from "@/lib/attendance-failure-store";
import { getAuthSession } from "@/lib/auth-storage";
import { queryKeys } from "@/lib/query-keys";
import { appealService } from "@/services/appeals";

const evidenceTypes = ["image/jpeg", "image/png", "image/webp"];
const maxEvidenceBytes = 5 * 1024 * 1024;

export function useStudentAppealForm(canCreate: boolean) {
  const { locale, message } = useLanguage();
  const t = appealMessages[locale];
  const common = message.common;
  const client = useQueryClient();
  const { execute, isLoading: isSubmitting, error: actionError, clearError } = useApi();
  const inFlight = useRef(false);
  const [isOpen, setOpen] = useState(false);
  const [eventId, setEventId] = useState("");
  const [explanation, setExplanation] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [validationError, setValidationError] = useState("");
  const [fileIssue, setFileIssue] = useState<"TYPE" | "SIZE" | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function reset() {
    setEventId("");
    setExplanation("");
    setFile(null);
    setFileIssue(null);
    setValidationError("");
    clearError();
  }

  function clearErrors() {
    setValidationError("");
    clearError();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreate || inFlight.current) return;
    if (!eventId) return setValidationError(common.selectEvent);
    if (explanation.trim().length < 20) {
      return setValidationError(
        common.explanationMin.replace("{count}", String(explanation.trim().length)),
      );
    }
    if (!file) return setValidationError(common.selectEvidence);
    inFlight.current = true;
    setValidationError("");
    await execute(
      async () => {
        const upload = (await appealService.upload(file.type)).data;
        await appealService.uploadEvidenceFile(upload, file, common.imageUploadError);
        const session = getAuthSession();
        // Local failure metadata is optional; unavailable IndexedDB must not block submission.
        const drafts = session
          ? await attendanceFailureStore.listForUser(session.user.id).catch(() => [])
          : [];
        const draft = drafts
          .filter(
            (item) =>
              item.eventId === eventId &&
              item.status === "FAILED" &&
              new Date(item.eventEnd) < new Date(),
          )
          .sort((left, right) => right.failedAt.localeCompare(left.failedAt))[0];
        const created = await appealService.create({
          eventId,
          explanation: explanation.trim(),
          failureCategory: draft?.failureCategory,
          failedAt: draft?.failedAt,
          evidenceKey: upload.key,
          evidenceName: file.name,
          evidenceMime: file.type,
          evidenceSize: file.size,
        });
        return { created, draftId: draft?.clientAttemptId };
      },
      {
        fallbackMessage: t.submitError,
        successMessage: t.submitSuccess,
        onSuccess: ({ created, draftId }) => {
          prependCachedEntity(client, queryKeys.appeals.mine, created.data);
          reset();
          setOpen(false);
          if (draftId) void attendanceFailureStore.remove(draftId).catch(() => undefined);
          void client.invalidateQueries({ queryKey: queryKeys.appeals.all });
        },
      },
    );
    inFlight.current = false;
  }

  return {
    isOpen,
    isSubmitting,
    eventId,
    explanation,
    file,
    preview,
    error: validationError || actionError,
    fileError:
      fileIssue === "TYPE"
        ? common.imageFormat
        : fileIssue === "SIZE"
          ? common.imageTooLarge
          : null,
    valid: Boolean(
      eventId &&
      file &&
      explanation.trim().length >= 20 &&
      explanation.trim().length <= 2000 &&
      canCreate,
    ),
    openForm: () => {
      if (canCreate && !inFlight.current) {
        clearErrors();
        setOpen(true);
      }
    },
    // Escape or a backdrop click only hides the form, so the draft survives an accidental close.
    closeForm: () => {
      if (!inFlight.current) setOpen(false);
    },
    discardForm: () => {
      if (!inFlight.current) {
        reset();
        setOpen(false);
      }
    },
    setEventId: (value: string) => {
      if (!inFlight.current) {
        setEventId(value);
        clearErrors();
      }
    },
    setExplanation: (value: string) => {
      if (!inFlight.current) {
        setExplanation(value);
        clearErrors();
      }
    },
    setFile: (value: File | null) => {
      if (inFlight.current) return;
      clearErrors();
      const issue =
        value && !evidenceTypes.includes(value.type)
          ? "TYPE"
          : value && value.size > maxEvidenceBytes
            ? "SIZE"
            : null;
      setFileIssue(issue);
      setFile(issue ? null : value);
    },
    submit,
  };
}
