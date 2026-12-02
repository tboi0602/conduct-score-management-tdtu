"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { useApi } from "@/hooks/api/useApi";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { queryKeys } from "@/lib/query-keys";
import { conductScoreService } from "@/services/conduct-scores";
import { eventService } from "@/services/events";
import type { BulkConductScoreAdjustmentResult } from "@/types/conduct-score";

type InputMode = "MANUAL" | "EXCEL";

function uniqueCodes(values: string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function isHeader(value: string) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  return ["mssv", "ma so sinh vien", "student code", "student id"].includes(normalized);
}

export function useBulkConductScoreAdjustment(semesterId: string) {
  const { locale } = useLanguage();
  const messages = conductScoreMessages[locale];
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [activeSemesterId, setActiveSemesterId] = useState(semesterId);
  const operationIds = useRef(new Map<string, string>());
  const submitting = useRef(false);
  const [responses, setResponses] = useState(new Map<string, BulkConductScoreAdjustmentResult>());
  const [isImporting, setIsImporting] = useState(false);
  const { execute, isLoading: isSaving, error: actionError, clearError } = useApi();
  const busy = isSaving || isImporting;
  const [criteriaId, setCriteriaId] = useState("");
  const [reason, setReason] = useState("");
  const [result, setResult] = useState("");
  const [inputMode, setInputMode] = useState<InputMode>("MANUAL");
  const [manualInput, setManualInput] = useState("");
  const [importedCodes, setImportedCodes] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");

  const criteria = useQuery({
    queryKey: queryKeys.conductScores.criteria,
    enabled: open,
    queryFn: () => eventService.criteria(1, undefined, 100),
    staleTime: 10 * 60_000,
  });
  const selectedCriterion = criteria.data?.data.find((item) => item.id === criteriaId) ?? null;
  const manualCodes = useMemo(() => uniqueCodes(manualInput.split(/\r?\n/)), [manualInput]);
  const studentCodes = inputMode === "MANUAL" ? manualCodes : importedCodes;
  const payload = {
    semesterId: activeSemesterId,
    criteriaId,
    reason: reason.trim(),
    result: result.trim(),
    studentCodes: [...studentCodes].sort(),
  };
  // Input order, whitespace and input mode do not change the adjustment itself.
  const payloadKey = JSON.stringify(payload);
  const response = responses.get(payloadKey) ?? null;

  const valid =
    !response &&
    Boolean(activeSemesterId && selectedCriterion) &&
    reason.trim().length >= 5 &&
    reason.trim().length <= 500 &&
    result.trim().length > 0 &&
    result.trim().length <= 100 &&
    studentCodes.length > 0 &&
    studentCodes.length <= 5_000;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy || submitting.current) return;
    const operationId = operationIds.current.get(payloadKey) ?? crypto.randomUUID();
    operationIds.current.set(payloadKey, operationId);
    submitting.current = true;
    void execute(
      () =>
        conductScoreService.bulkAdjust({
          ...payload,
          operationId,
        }),
      {
        fallbackMessage: messages.bulkAdjustmentError,
        onSuccess: async ({ data }) => {
          setResponses((previous) => new Map(previous).set(payloadKey, data));
          showToast(messages.bulkAdjustmentSuccess.replace("{count}", String(data.applied)));
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboardAll }),
          ]);
        },
      },
    ).finally(() => {
      submitting.current = false;
    });
  }

  const importExcel = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setIsImporting(true);
    setImportedCodes([]);
    clearError();
    setFileError("");
    setFileName(file.name);
    try {
      const { default: readXlsxFile } = await import("read-excel-file/browser");
      const sheets = await readXlsxFile(file);
      const rows = sheets[0]?.data ?? [];
      const values = rows.map((row) => String(row[0] ?? "").trim()).filter(Boolean);
      if (values[0] && isHeader(values[0])) values.shift();
      const codes = uniqueCodes(values);
      if (!codes.length) throw new Error("EMPTY_FILE");
      if (codes.length > 5_000) throw new Error("TOO_MANY_ROWS");
      setImportedCodes(codes);
    } catch {
      setImportedCodes([]);
      setFileError(messages.invalidExcelFile);
    } finally {
      setIsImporting(false);
    }
  };

  const close = () => {
    if (busy) return;
    setOpen(false);
    clearError();
  };

  return {
    open,
    activeSemesterId,
    openForm: () => {
      if (!semesterId || busy) return;
      setActiveSemesterId(semesterId);
      clearError();
      setOpen(true);
    },
    close,
    criteria,
    criteriaId,
    setCriteriaId,
    selectedCriterion,
    reason,
    setReason,
    result,
    setResult,
    inputMode,
    setInputMode,
    manualInput,
    setManualInput,
    importedCodes,
    fileName,
    fileError,
    importExcel,
    studentCodes,
    response,
    busy,
    isSaving,
    actionError,
    submit,
    valid,
  };
}
