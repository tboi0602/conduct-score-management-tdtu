"use client";

import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { Textarea } from "@/components/ui/Textarea";
import type { useConductScoreAdjustment } from "@/hooks/conduct-score/useConductScoreAdjustment";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

const formId = "conduct-score-adjustment";

export function ConductScoreAdjustmentPanel({
  state,
}: {
  state: ReturnType<typeof useConductScoreAdjustment>;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  return (
    <OpsDetailDrawer
      open={state.open}
      onClose={state.close}
      title={t.adjustment}
      subtitle={t.adjustmentDescription}
      storageKey="ops.drawer.width.conductScoreDetail"
      fullWidthOnMobile
      footer={
        <>
          <Button variant="secondary" disabled={state.isSaving} onClick={state.close}>
            {t.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={!state.valid} loading={state.isSaving}>
            {t.save}
          </Button>
        </>
      }
    >
      {state.open ? (
        <form id={formId} onSubmit={state.submit} className="space-y-4">
          <fieldset disabled={state.isSaving} className="min-w-0 space-y-4">
            <label className="block text-sm font-semibold text-[#263b58]">
              <span className="mb-1.5 block">{t.criteria}</span>
              <CustomSelect
                value={state.criteriaId}
                onChange={state.setCriteriaId}
                options={state.criteria.map((item) => ({ value: item.id, label: item.title }))}
                placeholder={t.criteria}
                disabled={state.isSaving}
                searchable
              />
            </label>
            <Input
              label={t.result}
              required
              maxLength={100}
              value={state.result}
              onChange={(event) => state.setResult(event.target.value)}
              placeholder={t.resultPlaceholder}
            />
            <Input
              label={t.points}
              type="number"
              required
              min={-100}
              max={100}
              step={1}
              value={state.points}
              onChange={(event) => state.setPoints(event.target.value)}
            />
            <Textarea
              label={t.reason}
              required
              minLength={5}
              maxLength={500}
              rows={4}
              value={state.reason}
              onChange={(event) => state.setReason(event.target.value)}
            />
            <p className="text-xs text-[#718096]">{t.adjustmentReasonHint}</p>
          </fieldset>
          {state.error ? (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}
        </form>
      ) : null}
    </OpsDetailDrawer>
  );
}
