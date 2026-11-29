"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import { conductScoreService } from "@/services/conduct-scores";
import { semesterService } from "@/services/events";
import type { ConductScoreFilters } from "@/types/conduct-score";
import { conductScoreMessages } from "@/i18n";

export function useConductScoresManagement() {
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<ConductScoreFilters>({ semesterId: "" });
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const client = useQueryClient();
  const { locale } = useLanguage();
  const mutationMessage = conductScoreMessages[locale];
  const { showToast } = useToast();
  const search = useDebounce(searchTerm.trim(), 500);
  const semesters = useQuery({
    queryKey: queryKeys.semesters.list({}),
    queryFn: () => semesterService.list(1, 100),
    staleTime: 10 * 60_000,
  });
  const academicOptions = useQuery({
    queryKey: queryKeys.academic.options,
    queryFn: adminService.getAcademicOptions,
    staleTime: 60 * 60_000,
  });
  useEffect(() => {
    const first = semesters.data?.data[0];
    if (first && !filters.semesterId)
      setFilters((current) => ({ ...current, semesterId: first.id }));
  }, [filters.semesterId, semesters.data?.data]);
  useEffect(() => {
    setPage(1);
    setFilters((current) => ({ ...current, search: search || undefined }));
  }, [search]);
  useEffect(() => {
    setSelectedStudentIds([]);
  }, [
    filters.semesterId,
    filters.facultyId,
    filters.majorId,
    filters.classId,
    filters.status,
    filters.ranking,
    search,
  ]);
  const list = useQuery({
    queryKey: queryKeys.conductScores.list({ ...filters, page }),
    queryFn: () => conductScoreService.list(page, 20, filters),
    enabled: Boolean(filters.semesterId),
    staleTime: 30_000,
  });
  const bulkFinalize = useMutation({
    mutationFn: (studentIds?: string[]) => {
      const { semesterId, ...activeFilters } = filters;
      return conductScoreService
        .bulkFinalize({ semesterId, filters: activeFilters, studentIds })
        .then((response) => response.data);
    },
    onSuccess: async (result) => {
      setSelectedStudentIds([]);
      showToast(mutationMessage.bulkFinalizeSuccess.replace("{count}", String(result.finalized)));
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.conductScores.all }),
        client.invalidateQueries({ queryKey: ["admin", "dashboard"] }),
      ]);
    },
    onError: () => showToast(mutationMessage.bulkFinalizeError, "error"),
  });
  const toggleStudent = (studentId: string) => {
    setSelectedStudentIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );
  };
  const toggleStudents = (studentIds: string[]) => {
    setSelectedStudentIds((current) => {
      const allSelected = studentIds.every((id) => current.includes(id));
      return allSelected
        ? current.filter((id) => !studentIds.includes(id))
        : [...new Set([...current, ...studentIds])];
    });
  };
  return {
    page,
    setPage,
    searchTerm,
    setSearchTerm,
    filters,
    setFilters,
    semesters,
    academicOptions,
    list,
    selectedStudentIds,
    toggleStudent,
    toggleStudents,
    bulkFinalize,
  };
}
