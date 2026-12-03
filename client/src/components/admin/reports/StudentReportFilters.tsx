"use client";

import { CustomSelect } from "@/components/ui/CustomSelect";
import type { useStudentReport } from "@/hooks/reports/useStudentReport";

const ranks = ["EXCELLENT", "GOOD", "FAIR", "AVERAGE", "POOR", "UNRATED"] as const;

export function StudentReportFilters({ state }: { state: ReturnType<typeof useStudentReport> }) {
  const { t, filters, metadata } = state;
  const disabled = state.exportBusy || state.isFetching;
  return (
    <>
      <CustomSelect
        className="w-44 shrink-0"
        value={state.effectiveSemesterId}
        onChange={state.setSemesterId}
        placeholder={t.semester}
        ariaLabel={t.semester}
        disabled={disabled}
        options={(metadata?.options.semesters ?? []).map((semester) => ({
          value: semester.id,
          label: `${semester.year} · ${semester.type}`,
        }))}
      />
      {state.showFaculty ? (
        <CustomSelect
          className="w-44 shrink-0"
          value={filters.facultyId ?? ""}
          onChange={state.setFacultyId}
          placeholder={t.allFaculties}
          ariaLabel={t.faculty}
          disabled={disabled}
          options={(metadata?.options.faculties ?? []).map((item) => ({
            value: item.id,
            label: item.name,
          }))}
        />
      ) : null}
      <CustomSelect
        className="w-44 shrink-0"
        value={filters.majorId ?? ""}
        onChange={state.setMajorId}
        placeholder={t.allMajors}
        ariaLabel={t.major}
        disabled={disabled}
        options={(metadata?.options.majors ?? []).map((item) => ({
          value: item.id,
          label: item.name,
        }))}
      />
      <CustomSelect
        className="w-44 shrink-0"
        value={filters.classId ?? ""}
        onChange={state.setClassId}
        placeholder={t.allClasses}
        ariaLabel={t.class}
        disabled={disabled}
        options={(metadata?.options.classes ?? []).map((item) => ({
          value: item.id,
          label: item.code,
        }))}
      />
      <CustomSelect
        className="w-44 shrink-0"
        value={filters.ranking ?? ""}
        onChange={state.setRanking}
        placeholder={t.allRanks}
        ariaLabel={t.rankingLabel}
        disabled={disabled}
        options={ranks.map((rank) => ({ value: rank, label: t.ranks[rank] }))}
      />
    </>
  );
}
