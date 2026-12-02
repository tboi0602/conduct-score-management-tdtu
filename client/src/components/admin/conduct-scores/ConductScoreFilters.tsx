"use client";

import { CustomSelect } from "@/components/ui/CustomSelect";
import { CONDUCT_SCORE_RANKINGS } from "@/hooks/conduct-score/useConductScoreFilters";
import type { useConductScoresManagement } from "@/hooks/conduct-score/useConductScoresManagement";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

export function ConductScoreFilters({
  state,
}: {
  state: ReturnType<typeof useConductScoresManagement>;
}) {
  const { t, filters } = state;
  const { t: admin } = useAdminTranslations();
  const className = "w-44 shrink-0 max-md:w-full";
  return (
    <>
      <CustomSelect
        className={className}
        value={filters.semesterId}
        onChange={state.setSemester}
        ariaLabel={t.semester}
        placeholder={t.semester}
        disabled={state.semesters.isPending || state.semesters.isError}
        options={(state.semesters.data?.data ?? []).map((semester) => ({
          value: semester.id,
          label: `${admin[semester.type]} · ${semester.year}`,
        }))}
      />
      <CustomSelect
        className={className}
        value={filters.status ?? ""}
        onChange={state.setStatus}
        ariaLabel={t.status}
        placeholder={t.allStatuses}
        options={[
          { value: "DRAFT", label: t.draft },
          { value: "FINAL", label: t.final },
        ]}
      />
      <CustomSelect
        className={className}
        value={filters.ranking ?? ""}
        onChange={state.setRanking}
        ariaLabel={t.ranking}
        placeholder={t.allRankings}
        options={CONDUCT_SCORE_RANKINGS.map((value) => ({ value, label: t.rankings[value] }))}
      />
      {state.canFilterAllFaculties ? (
        <CustomSelect
          className={className}
          value={filters.facultyId ?? ""}
          onChange={state.setFaculty}
          placeholder={t.allFaculties}
          searchable
          disabled={state.academicOptions.isPending || state.academicOptions.isError}
          options={[
            ...state.faculties.map((faculty) => ({
              value: faculty.id,
              label: `${faculty.code} — ${faculty.name}`,
            })),
          ]}
        />
      ) : null}
      <CustomSelect
        className={className}
        value={filters.majorId ?? ""}
        onChange={state.setMajor}
        placeholder={t.allMajors}
        searchable
        disabled={
          !filters.facultyId || state.academicOptions.isPending || state.academicOptions.isError
        }
        options={[
          ...state.majors.map((major) => ({
            value: major.id,
            label: `${major.code} — ${major.name}`,
          })),
        ]}
      />
      <CustomSelect
        className={className}
        value={filters.classId ?? ""}
        onChange={state.setClassId}
        placeholder={t.allClasses}
        searchable
        disabled={
          !filters.majorId || state.academicOptions.isPending || state.academicOptions.isError
        }
        options={[
          ...state.classes.map((item) => ({
            value: item.id,
            label: `${item.code} — ${item.name}`,
          })),
        ]}
      />
    </>
  );
}
