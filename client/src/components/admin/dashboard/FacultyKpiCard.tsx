"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { DashboardEmpty, DashboardPanel } from "@/components/admin/dashboard/DashboardPanel";
import { FacultyKpiChart } from "@/components/admin/dashboard/FacultyKpiChart";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useFacultyKpiQuery } from "@/hooks/faculty-kpi/useFacultyKpiQuery";
import { facultyKpiMessages } from "@/i18n";

export function FacultyKpiCard({ semesterId }: { semesterId: string }) {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  const router = useRouter();
  const { can } = useAdminAccess();
  const kpi = useFacultyKpiQuery(semesterId);
  const faculties = kpi.data?.data.faculties ?? [];
  const openMatrix = can("conduct-score.read")
    ? (facultyId: string) =>
        router.push(`/admin/score-gaps?semesterId=${semesterId}&facultyId=${facultyId}`)
    : undefined;
  const charts = [
    {
      title: t.fairOrAbove,
      data: faculties.map((faculty) => ({
        facultyId: faculty.facultyId,
        code: faculty.facultyCode,
        actual: faculty.ratedStudents ? faculty.fairOrAbovePercent : null,
        target: faculty.targets.minFairOrAbovePercent,
      })),
    },
    {
      title: t.poorPercent,
      data: faculties.map((faculty) => ({
        facultyId: faculty.facultyId,
        code: faculty.facultyCode,
        actual: faculty.ratedStudents ? faculty.poorPercent : null,
        target: faculty.targets.maxPoorPercent,
      })),
    },
  ];

  return (
    <DashboardPanel
      title={t.title}
      description={t.cardHint}
      action={
        <Link
          href="/admin/faculty-kpi"
          className="shrink-0 text-xs font-semibold text-[#154a9b] hover:underline"
        >
          {t.configure}
        </Link>
      }
    >
      {kpi.error ? (
        <DashboardEmpty message={extractServerErrorMessage(kpi.error, t.loadError)} />
      ) : null}
      {kpi.data && !faculties.length ? <DashboardEmpty message={t.noData} /> : null}
      {faculties.length ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {charts.map((chart) => (
              <FacultyKpiChart
                key={chart.title}
                title={chart.title}
                data={chart.data}
                actualLabel={t.actual}
                targetLabel={t.target}
                onSelect={openMatrix}
              />
            ))}
          </div>
          {openMatrix ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {faculties.map((faculty) => (
                <Button
                  key={faculty.facultyId}
                  size="sm"
                  variant="secondary"
                  onClick={() => openMatrix(faculty.facultyId)}
                >
                  {faculty.facultyCode}
                </Button>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </DashboardPanel>
  );
}
