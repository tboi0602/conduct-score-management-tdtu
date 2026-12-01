"use client";

import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import {
  SEMESTER_TYPES,
  type useSemesterManagement,
} from "@/hooks/semesters/useSemesterManagement";

export function SemesterFilters({ state }: { state: ReturnType<typeof useSemesterManagement> }) {
  const { t } = state;
  return (
    <form
      onSubmit={state.applyFilters}
      className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 bg-[#f7f9fc] px-3 pb-2 sm:flex"
    >
      <div className="min-w-0 sm:w-32">
        <Input
          type="number"
          min={2000}
          max={2100}
          step={1}
          aria-label={t.year}
          placeholder={t.year}
          value={state.yearDraft}
          onChange={(event) => state.setYearDraft(event.target.value)}
        />
      </div>
      <CustomSelect
        value={state.typeDraft}
        onChange={state.setTypeDraft}
        placeholder={t.allSemesterTypes}
        ariaLabel={t.semesterType}
        options={SEMESTER_TYPES.map((value) => ({ value, label: t[value] }))}
        className="min-w-0 sm:w-44"
      />
      <div className="col-span-2 flex flex-wrap justify-end gap-2">
        <Button type="submit" size="sm" variant="secondary">
          {t.applyFilter}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={state.clearFilters}>
          {t.clearFilter}
        </Button>
      </div>
    </form>
  );
}
