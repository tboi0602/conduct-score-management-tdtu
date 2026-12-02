"use client";

import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useStudentReportExport } from "@/hooks/reports/useStudentReportExport";
import { useStudentReportFilters } from "@/hooks/reports/useStudentReportFilters";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { reportMessages } from "@/i18n/report-messages";
import { queryKeys } from "@/lib/query-keys";
import { reportsService } from "@/services/reports";
import type { StudentReport } from "@/types/admin";

export type StudentReportRow = StudentReport["items"][number];
export type StudentReportMetadata = Omit<StudentReport, "items" | "pagination">;

export function useStudentReport() {
  const { locale } = useAdminTranslations();
  const t = reportMessages[locale];
  const access = useAdminAccess();
  const filterState = useStudentReportFilters();
  const list = usePaginatedData<StudentReportRow, StudentReportMetadata>(
    queryKeys.reports.students(filterState.filters),
    async (page, limit) => {
      const { data } = await reportsService.students(filterState.filters, page, limit);
      const { items, pagination, ...metadata } = data;
      return { ok: true, data: items, pagination, metadata };
    },
    100,
    { enabled: !access.isLoading && access.can("dashboard.read"), staleTime: 30_000 },
  );
  const exports = useStudentReportExport(list.metadata, filterState.filters, locale);

  return {
    ...filterState,
    ...list,
    ...exports,
    t,
    locale,
    canRead: access.can("dashboard.read"),
    isLoading: access.isLoading || list.isLoading,
    error: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
    showFaculty: Boolean(list.metadata?.canManageAllFaculties),
    effectiveSemesterId: filterState.filters.semesterId || list.metadata?.semester?.id || "",
    exportDisabled:
      !list.metadata?.semester ||
      list.pagination.total === 0 ||
      list.isFetching ||
      Boolean(list.requestError) ||
      filterState.searchPending ||
      exports.exportBusy,
  };
}
