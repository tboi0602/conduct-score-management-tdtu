"use client";

import { FileSpreadsheet, Upload } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { Textarea } from "@/components/ui/Textarea";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import type { useBulkConductScoreAdjustment } from "@/hooks/conduct-score/useBulkConductScoreAdjustment";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

const formId = "bulk-conduct-score-adjustment";

export function BulkAdjustmentAction({
  state,
  semesterLabel,
}: {
  state: ReturnType<typeof useBulkConductScoreAdjustment>;
  semesterLabel: string;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const { response } = state;
  return (
    <OpsDetailDrawer
      open={state.open}
      onClose={state.close}
      title={t.bulkAdjustment}
      subtitle={t.bulkAdjustmentDescription}
      storageKey="ops.drawer.width.conductScoreAdjustment"
      fullWidthOnMobile
      footer={
        <>
          <Button variant="secondary" disabled={state.busy} onClick={state.close}>
            {t.cancel}
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={!state.valid || state.busy}
            loading={state.isSaving}
          >
            {t.applyBulkAdjustment}
          </Button>
        </>
      }
    >
      {state.open ? (
        <form id={formId} onSubmit={state.submit} className="space-y-5">
          {state.criteria.error ? (
            <div role="alert" className="space-y-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <p>{extractServerErrorMessage(state.criteria.error, t.loadError)}</p>
              <Button variant="secondary" size="sm" onClick={() => void state.criteria.refetch()}>
                {t.retry}
              </Button>
            </div>
          ) : null}
          <fieldset disabled={state.busy} className="min-w-0 space-y-4">
            <Input label={t.semester} readOnly value={semesterLabel} />
            <label className="block text-sm font-semibold text-[#40546f]">
              <span className="mb-1.5 block">{t.criteria}</span>
              <CustomSelect
                value={state.criteriaId}
                onChange={state.setCriteriaId}
                placeholder={t.criteria}
                searchable
                disabled={state.busy || state.criteria.isPending || state.criteria.isError}
                options={(state.criteria.data?.data ?? []).map((criterion) => ({
                  value: criterion.id,
                  label: `${criterion.title} - ${criterion.defaultPoints} ${t.point.toLowerCase()}`,
                }))}
              />
            </label>
            <Input
              label={t.defaultPoints}
              readOnly
              value={state.selectedCriterion?.defaultPoints ?? ""}
            />
            <Input
              label={t.result}
              required
              maxLength={100}
              value={state.result}
              onChange={(event) => state.setResult(event.target.value)}
              placeholder={t.resultPlaceholder}
            />
            <Textarea
              label={t.reason}
              required
              minLength={5}
              maxLength={500}
              value={state.reason}
              onChange={(event) => state.setReason(event.target.value)}
              rows={3}
            />
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#edf2f7] p-1">
              {(["MANUAL", "EXCEL"] as const).map((mode) => (
                <Button
                  key={mode}
                  variant={state.inputMode === mode ? "secondary" : "ghost"}
                  aria-pressed={state.inputMode === mode}
                  onClick={() => state.setInputMode(mode)}
                >
                  {mode === "MANUAL" ? t.manualInput : t.excelImport}
                </Button>
              ))}
            </div>
            {state.inputMode === "MANUAL" ? (
              <Textarea
                label={t.studentCodes}
                value={state.manualInput}
                onChange={(event) => state.setManualInput(event.target.value)}
                placeholder={t.studentCodesPlaceholder}
                className="font-mono"
                rows={7}
              />
            ) : (
              <div>
                <label className="flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-[#9eb6d5] bg-[#f7faff] px-4 py-6 text-center">
                  <FileSpreadsheet size={28} className="text-[#154a9b]" />
                  <span className="mt-3 text-sm font-bold text-[#263b58]">{t.chooseExcelFile}</span>
                  <span className="mt-1 text-xs text-[#718096]">{t.excelColumnHint}</span>
                  <input
                    type="file"
                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    disabled={state.busy}
                    onChange={(event) => void state.importExcel(event)}
                    className="sr-only"
                  />
                  <span className="mt-4 inline-flex max-w-full items-center gap-2 text-xs font-bold text-[#154a9b]">
                    <Upload size={15} className="shrink-0" />
                    <span className="break-all">{state.fileName || t.browseFile}</span>
                  </span>
                </label>
                {state.fileError ? (
                  <p role="alert" className="mt-2 text-sm text-[#bd3343]">
                    {state.fileError}
                  </p>
                ) : null}
              </div>
            )}
            <p className="text-sm font-semibold text-[#52647d]">
              {t.detectedStudents.replace("{count}", String(state.studentCodes.length))}
            </p>
            {state.studentCodes.length > 5_000 ? (
              <p role="alert" className="text-sm text-[#bd3343]">
                {t.tooManyStudents}
              </p>
            ) : null}
          </fieldset>
          {response ? (
            <div
              role="status"
              className="rounded-xl border border-[#bfd5ee] bg-[#f2f7fd] p-4 text-sm text-[#40546f]"
            >
              <p className="font-bold text-[#154a9b]">
                {t.bulkApplied.replace("{count}", String(response.applied))}
              </p>
              {response.skippedFinalized ? (
                <p className="mt-1">
                  {t.bulkSkippedFinalized.replace("{count}", String(response.skippedFinalized))}
                </p>
              ) : null}
              {response.notFoundCodes.length ? (
                <p className="mt-1 break-words text-[#a33a48]">
                  {t.studentCodesNotFound}: {response.notFoundCodes.join(", ")}
                </p>
              ) : null}
            </div>
          ) : null}
          {state.actionError ? (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {state.actionError}
            </p>
          ) : null}
        </form>
      ) : null}
    </OpsDetailDrawer>
  );
}
