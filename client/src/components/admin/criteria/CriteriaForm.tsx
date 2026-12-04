"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import {
  MAX_CRITERIA_POINTS,
  type useCriteriaManagement,
} from "@/hooks/criteria/useCriteriaManagement";

const formId = "criteria-form";

export function CriteriaForm({ state }: { state: ReturnType<typeof useCriteriaManagement> }) {
  const { t, editing, isSaving } = state;

  return (
    <OpsDetailDrawer
      open={state.isModalOpen}
      onClose={state.closeModal}
      title={editing ? t.editCriteria : t.addCriteria}
      storageKey="ops.drawer.width.criteria"
      fullWidthOnMobile
      footer={
        <>
          <Button variant="secondary" onClick={state.closeModal} disabled={isSaving}>
            {t.cancel}
          </Button>
          <Button type="submit" form={formId} loading={isSaving}>
            {t.save}
          </Button>
        </>
      }
    >
      {state.isModalOpen ? (
        <form id={formId} key={editing?.id ?? "new"} onSubmit={state.submit} className="space-y-4">
          <fieldset disabled={isSaving} className="space-y-4">
            <Input
              label={t.criteriaName}
              name="title"
              required
              maxLength={255}
              defaultValue={editing?.title ?? ""}
            />
            <Input
              label={t.maxPoints}
              name="maxPoints"
              type="number"
              min={0}
              max={MAX_CRITERIA_POINTS}
              step={1}
              required
              defaultValue={editing?.maxPoints ?? 0}
            />
            <Input
              label={t.defaultPoints}
              name="defaultPoints"
              type="number"
              min={0}
              max={MAX_CRITERIA_POINTS}
              step={1}
              required
              defaultValue={editing?.defaultPoints ?? 0}
            />
            <label className="flex items-start gap-2 text-sm text-[#263b58]">
              <input
                type="checkbox"
                name="isBonus"
                defaultChecked={editing?.isBonus ?? false}
                className="mt-0.5 h-4 w-4 accent-[#154a9b]"
              />
              <span>{t.bonusCriteria}</span>
            </label>
          </fieldset>
          {state.actionError ? (
            <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-sm text-[#b72e3f]">
              {state.actionError}
            </p>
          ) : null}
        </form>
      ) : null}
    </OpsDetailDrawer>
  );
}
