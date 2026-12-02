"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { useFacultyKpiQuery } from "@/hooks/faculty-kpi/useFacultyKpiQuery";
import { useSemesterSelection } from "@/hooks/shared/useSemesterSelection";
import { facultyKpiMessages } from "@/i18n";
import { queryKeys } from "@/lib/query-keys";
import { facultyKpiService } from "@/services/faculty-kpi";
import type { FacultyKpiRow, KpiTargets } from "@/types/faculty-kpi";

/** `facultyId` null means the school-wide default is being edited. */
export type KpiEditing = { facultyId: string | null; name: string; targets: KpiTargets };

export function useFacultyKpi() {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  const semester = useSemesterSelection();
  const client = useQueryClient();
  const api = useApi();
  const [editing, setEditing] = useState<KpiEditing | null>(null);
  const [resetting, setResetting] = useState<FacultyKpiRow | null>(null);
  const kpi = useFacultyKpiQuery(semester.semesterId);
  const refresh = () => client.invalidateQueries({ queryKey: queryKeys.facultyKpi.all });

  const save = async (targets: KpiTargets) => {
    if (!editing) return;
    await api.execute(() => facultyKpiService.updateTargets(editing.facultyId, targets), {
      successMessage: t.saved,
      fallbackMessage: t.saveError,
      onSuccess: async () => {
        setEditing(null);
        await refresh();
      },
    });
  };
  const confirmReset = async () => {
    if (!resetting) return;
    await api.execute(() => facultyKpiService.resetTargets(resetting.facultyId), {
      successMessage: t.resetDone,
      fallbackMessage: t.saveError,
      onSuccess: async () => {
        setResetting(null);
        await refresh();
      },
    });
  };

  return {
    ...semester,
    kpi,
    editing,
    setEditing,
    resetting,
    setResetting,
    save,
    confirmReset,
    isSaving: api.isLoading,
    saveError: api.error,
    clearError: api.clearError,
  };
}
