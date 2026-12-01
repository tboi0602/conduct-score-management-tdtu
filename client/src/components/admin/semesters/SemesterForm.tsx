"use client";

import { useState, type FormEvent } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { SEMESTER_TYPES } from "@/hooks/semesters/useSemesterManagement";
import type { Semester } from "@/types/events";

export function SemesterForm({
  id,
  semester,
  saving,
  error,
  onSubmit,
}: {
  id: string;
  semester: Semester | null;
  saving: boolean;
  error: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { t } = useAdminTranslations();
  const [type, setType] = useState<string>(semester?.type ?? "HK1");
  return (
    <form
      id={id}
      onSubmit={(event) => {
        if (!type) {
          event.preventDefault();
          return;
        }
        onSubmit(event);
      }}
      className="space-y-4"
    >
      <fieldset disabled={saving} className="space-y-4">
        <Input
          label={t.year}
          name="year"
          type="number"
          min={2000}
          max={2100}
          step={1}
          required
          defaultValue={semester?.year ?? new Date().getFullYear()}
        />
        <div className="space-y-1.5 text-sm font-semibold text-[#263b58]">
          <p>{t.semesterType}</p>
          <CustomSelect
            name="type"
            value={type}
            onChange={setType}
            placeholder={t.selectSemesterType}
            ariaLabel={t.semesterType}
            options={SEMESTER_TYPES.map((value) => ({ value, label: t[value] }))}
            disabled={saving}
          />
          {!type ? (
            <p role="alert" className="text-xs text-[#b72e3f]">
              {t.selectSemesterType}
            </p>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.startDate}
            name="startDate"
            type="date"
            required
            defaultValue={semester?.startDate?.slice(0, 10) ?? ""}
          />
          <Input
            label={t.endDate}
            name="endDate"
            type="date"
            required
            defaultValue={semester?.endDate?.slice(0, 10) ?? ""}
          />
        </div>
      </fieldset>
      {error ? (
        <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-sm text-[#b72e3f]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
