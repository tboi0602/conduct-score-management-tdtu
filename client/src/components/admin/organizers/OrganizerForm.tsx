"use client";

import { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { useAcademicOptions } from "@/hooks/academic/useAcademicOptions";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import type { useOrganizerManagement } from "@/hooks/organizers/useOrganizerManagement";

export function OrganizerForm({
  id,
  state,
}: {
  id: string;
  state: ReturnType<typeof useOrganizerManagement>;
}) {
  const { copy, editing, isSaving, actionError, t } = state;
  const [facultyId, setFacultyId] = useState(editing?.facultyId ?? "");
  const options = useAcademicOptions();
  const faculties = options.data?.data ?? [];

  return (
    <form id={id} onSubmit={state.submit} className="space-y-4">
      <fieldset disabled={isSaving} className="space-y-4">
        <Input
          label={copy.code}
          name="code"
          required
          maxLength={50}
          defaultValue={editing?.code ?? ""}
        />
        <Input
          label={copy.name}
          name="name"
          required
          maxLength={150}
          defaultValue={editing?.name ?? ""}
        />
        <div className="space-y-1.5 text-sm font-semibold">
          <p>{copy.parent}</p>
          <CustomSelect
            name="facultyId"
            value={facultyId}
            onChange={setFacultyId}
            options={faculties.map((faculty) => ({
              value: faculty.id,
              label: `${faculty.code} — ${faculty.name}`,
            }))}
            ariaLabel={copy.parent}
            placeholder={copy.university}
            disabled={isSaving || options.isPending || options.isError}
            searchable
          />
          <p className="text-xs font-normal text-[#66758a]">{copy.parentHint}</p>
          {options.error ? (
            <p role="alert" className="text-xs text-[#b72e3f]">
              {extractServerErrorMessage(options.error, t.loadError)}
            </p>
          ) : null}
        </div>
      </fieldset>
      {actionError ? (
        <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-sm text-[#b72e3f]">
          {actionError}
        </p>
      ) : null}
    </form>
  );
}
