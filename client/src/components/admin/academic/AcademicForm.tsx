"use client";

import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import type { useAcademicManagement } from "@/hooks/academic/useAcademicManagement";
import type { AcademicKind } from "@/types/admin";

export function AcademicForm({
  kind,
  state,
}: {
  kind: AcademicKind;
  state: ReturnType<typeof useAcademicManagement>;
}) {
  const { text, form } = state;
  const { editing, open, pending } = form;
  const label = text[kind];
  const formId = `academic-${kind}-form`;
  const needsFaculty = kind !== "faculties";
  const needsMajor = kind === "classes";
  const canSave = (!needsFaculty || form.formFacultyId) && (!needsMajor || form.formMajorId);

  return (
    <OpsDetailDrawer
      open={open}
      onClose={form.closeForm}
      title={editing ? label.edit : label.add}
      subtitle={editing?.name}
      storageKey={`ops.drawer.width.academic.${kind}`}
      fullWidthOnMobile
      footer={
        <>
          <Button variant="secondary" onClick={form.closeForm} disabled={pending}>
            {text.cancel}
          </Button>
          <Button type="submit" form={formId} loading={pending} disabled={!canSave}>
            {text.save}
          </Button>
        </>
      }
    >
      <form key={form.formVersion} id={formId} onSubmit={form.submit} className="space-y-4">
        <Input
          name="code"
          label={text.code}
          required
          maxLength={50}
          defaultValue={editing?.code ?? ""}
          disabled={pending}
        />
        <Input
          name="name"
          label={text.name}
          required
          maxLength={needsMajor ? 100 : 150}
          defaultValue={editing?.name ?? ""}
          disabled={pending}
        />
        {needsFaculty ? (
          <div className="space-y-1.5 text-sm font-semibold text-[#263b58]">
            <p>{text.faculty}</p>
            {state.classScoped ? (
              <p className="rounded-lg border border-[#d5e0ed] bg-[#f7faff] px-3 py-2">
                {state.scopedFaculty?.name ?? text.selectFaculty}
              </p>
            ) : (
              <CustomSelect
                value={form.formFacultyId}
                onChange={form.changeFormFaculty}
                options={state.faculties.map((faculty) => ({
                  value: faculty.id,
                  label: `${faculty.code} — ${faculty.name}`,
                }))}
                ariaLabel={text.faculty}
                placeholder={text.selectFaculty}
                disabled={pending}
                searchable
              />
            )}
          </div>
        ) : null}
        {needsMajor ? (
          <div className="space-y-1.5 text-sm font-semibold text-[#263b58]">
            <p>{text.major}</p>
            <CustomSelect
              value={form.formMajorId}
              onChange={form.setFormMajorId}
              options={form.formMajors.map((major) => ({
                value: major.id,
                label: `${major.code} — ${major.name}`,
              }))}
              ariaLabel={text.major}
              placeholder={text.selectMajor}
              disabled={pending || !form.formFacultyId}
              searchable
            />
          </div>
        ) : null}
        {(needsFaculty && state.optionsError) || form.actionError ? (
          <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-xs text-[#b72e3f]">
            {form.actionError ?? state.optionsError}
          </p>
        ) : null}
      </form>
    </OpsDetailDrawer>
  );
}
