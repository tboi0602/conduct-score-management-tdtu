"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { DashboardBreakdown } from "@/components/admin/dashboard/DashboardBreakdown";
import { DashboardComparison } from "@/components/admin/dashboard/DashboardComparison";
import { DashboardHeader } from "@/components/admin/dashboard/DashboardHeader";
import { FacultyKpiCard } from "@/components/admin/dashboard/FacultyKpiCard";
import { DashboardKpis } from "@/components/admin/dashboard/DashboardKpis";
import { DashboardPermissionsModal } from "@/components/admin/dashboard/DashboardPermissionsModal";
import { DashboardTopEvents } from "@/components/admin/dashboard/DashboardTopEvents";
import { DASHBOARD_COLORS } from "@/components/admin/dashboard/dashboardColors";
import { rankingLabel } from "@/components/conduct-scores/ConductScoreReport";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useDashboardData } from "@/hooks/dashboard/useDashboardData";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import type { ConductScoreRanking } from "@/types/conduct-score";

const RANKING_ORDER: ConductScoreRanking[] = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR"];

const chartPlaceholder = (height: string, span = "") => {
  function ChartPlaceholder() {
    return <div className={`${height} ${span} animate-pulse rounded-2xl bg-[#eaf0f7]`} />;
  }
  return ChartPlaceholder;
};

const DashboardTrendChart = dynamic(
  () => import("./DashboardCharts").then((module) => module.DashboardTrendChart),
  { ssr: false, loading: chartPlaceholder("h-[340px]", "xl:col-span-2") },
);

const DashboardRankingChart = dynamic(
  () => import("./DashboardCharts").then((module) => module.DashboardRankingChart),
  { ssr: false, loading: chartPlaceholder("h-[316px]") },
);

export function EnhancedDashboard() {
  const { t, locale } = useDashboardText();
  const access = useAdminAccess();
  const state = useDashboardData(access.can("dashboard.read"));
  const [permissionsOpen, setPermissionsOpen] = useState(false);

  if (
    access.isLoading ||
    state.semesters.isPending ||
    (state.semesterId && state.dashboard.isPending)
  )
    return <PageLoadingSkeleton />;
  if (!state.semesterId) {
    const semesterText = conductScoreMessages[locale];
    return (
      <section className="space-y-4 p-6">
        <CustomSelect
          value={state.semesterId}
          onChange={state.setSemesterId}
          placeholder={t.semester}
          ariaLabel={t.semester}
          options={(state.semesters.data?.data ?? []).map((item) => ({
            value: item.id,
            label: `${item.type} · ${item.year}`,
          }))}
        />
        <p role={state.semesters.error ? "alert" : "status"} className="text-sm text-[#52647d]">
          {state.semesters.error
            ? extractServerErrorMessage(state.semesters.error, t.loadError)
            : state.semesters.data?.data.length
              ? semesterText.selectSemester
              : semesterText.noSemesters}
        </p>
      </section>
    );
  }
  const data = state.dashboard.data;
  if (!data) return <p className="m-6 rounded-2xl bg-red-50 p-4 text-red-700">{t.loadError}</p>;

  const lifecycle = [
    {
      key: "ongoing",
      label: t.ongoing,
      value: data.totals.events.ongoing,
      color: DASHBOARD_COLORS.brand,
    },
    {
      key: "upcoming",
      label: t.upcoming,
      value: data.totals.events.upcoming,
      color: DASHBOARD_COLORS.brandSoft,
    },
    {
      key: "completed",
      label: t.completed,
      value: data.totals.events.completed,
      color: DASHBOARD_COLORS.success,
    },
  ];
  const outcomes = [
    {
      key: "attended",
      label: t.attendedShort,
      value: data.attendance.attended,
      color: DASHBOARD_COLORS.success,
    },
    { key: "late", label: t.late, value: data.attendance.late, color: DASHBOARD_COLORS.warning },
    {
      key: "absent",
      label: t.absent,
      value: data.attendance.absent,
      color: DASHBOARD_COLORS.danger,
    },
  ];
  const rankings = [...data.rankings]
    .sort(
      (a, b) =>
        RANKING_ORDER.indexOf(a.name as ConductScoreRanking) -
        RANKING_ORDER.indexOf(b.name as ConductScoreRanking),
    )
    .map((item) => ({
      ...item,
      name: rankingLabel(item.name as ConductScoreRanking, locale),
    }));

  return (
    <section className="h-full overflow-y-auto bg-[#f5f7fb]">
      <div className="mx-auto max-w-[1440px] space-y-5 px-3 py-4 sm:px-4 sm:py-6">
        <DashboardHeader
          isGlobal={data.scope === "GLOBAL"}
          facultyName={access.profile?.effectiveFaculty?.name}
          semesterId={state.semesterId}
          semesterOptions={(state.semesters.data?.data ?? []).map((item) => ({
            value: item.id,
            label: `${item.type} · ${item.year}`,
          }))}
          onSemesterChange={state.setSemesterId}
          permissionCount={access.profile?.permissions.length ?? 0}
          onOpenPermissions={() => setPermissionsOpen(true)}
        />

        <DashboardKpis data={data} />

        <div className="grid gap-5 xl:grid-cols-3">
          <DashboardTrendChart trend={data.trend} />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
            <DashboardBreakdown
              title={t.lifecycleTitle}
              totalLabel={t.lifecycleTotal}
              items={lifecycle}
            />
            <DashboardBreakdown
              title={t.attendanceTitle}
              totalLabel={t.attendanceTotal}
              items={outcomes}
            />
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <DashboardRankingChart rankings={rankings} />
          <DashboardComparison data={data} />
        </div>

        <FacultyKpiCard semesterId={state.semesterId} />

        <DashboardTopEvents events={data.topEvents} />
      </div>

      <DashboardPermissionsModal
        open={permissionsOpen}
        onClose={() => setPermissionsOpen(false)}
        permissions={access.profile?.permissions ?? []}
      />
    </section>
  );
}
