"use client";

import { FileImage, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { useStudentAppeals } from "@/hooks/appeals/useStudentAppeals";

export function StudentAppealForm({ state }: { state: ReturnType<typeof useStudentAppeals> }) {
  const { t, form, eligible } = state;
  const disabled = form.isSubmitting || !state.canCreate;
  const canChooseEvent = !disabled && !eligible.isPending && !eligible.isError;
  return (
    <Modal
      open={form.isOpen}
      onClose={form.closeForm}
      title={t.createAppeal}
      description={t.studentSubtitle}
      size="lg"
    >
      <form
        onSubmit={(event) => void form.submit(event)}
        aria-busy={form.isSubmitting}
        className="space-y-4"
      >
        {state.eligibleError ? (
          <div role="alert" className="space-y-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <p>{state.eligibleError}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void eligible.refetch()}
              disabled={eligible.isFetching}
            >
              {t.retry}
            </Button>
          </div>
        ) : null}
        {!eligible.isPending && !eligible.isError && !eligible.data?.length ? (
          <p role="status" className="text-sm text-[#52647d]">
            {t.noEligibleEvents}
          </p>
        ) : null}
        <fieldset disabled={disabled} className="min-w-0 space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold text-[#263b58]">{t.eventLabel}</p>
            <CustomSelect
              value={form.eventId}
              onChange={form.setEventId}
              placeholder={t.selectEvent}
              ariaLabel={t.eventLabel}
              searchable
              disabled={!canChooseEvent}
              options={(eligible.data ?? []).map((event) => ({
                value: event.id,
                label: event.name,
              }))}
            />
          </div>
          <Textarea
            label={t.explanation}
            value={form.explanation}
            onChange={(event) => form.setExplanation(event.target.value)}
            required
            minLength={20}
            maxLength={2000}
            rows={5}
            placeholder={t.explanationPlaceholder}
            aria-describedby="appeal-explanation-length"
          />
          <p
            id="appeal-explanation-length"
            className={`text-right text-xs ${form.explanation.trim().length < 20 ? "text-amber-700" : "text-emerald-700"}`}
          >
            {t.minimumCharacters.replace("{count}", String(form.explanation.trim().length))}
          </p>
          <div>
            <label
              htmlFor="student-appeal-evidence"
              className="mb-1.5 block text-sm font-semibold text-[#263b58]"
            >
              {t.evidenceImage}
            </label>
            <input
              id="student-appeal-evidence"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={t.evidenceImage}
              aria-describedby="appeal-evidence-hint"
              className="peer sr-only"
              onChange={(event) => {
                form.setFile(event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
            <label
              htmlFor="student-appeal-evidence"
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#cdd9e7] px-3 py-2 text-sm peer-focus-visible:ring-2 peer-focus-visible:ring-[#154a9b]/30 peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
            >
              <FileImage size={18} className="shrink-0 text-[#154a9b]" />
              <span className="shrink-0 font-semibold text-[#154a9b]">{t.chooseImage}</span>
              <span className="min-w-0 truncate text-[#52647d]">
                {form.file?.name ?? t.noImageSelected}
              </span>
            </label>
            <p id="appeal-evidence-hint" className="mt-2 text-xs text-[#718096]">
              {t.imageHint}
            </p>
            {form.file ? (
              <p className="mt-1 text-xs text-[#52647d]">
                {t.imageSize.replace("{size}", (form.file.size / 1024 / 1024).toFixed(2))}
              </p>
            ) : null}
            {form.fileError ? (
              <p role="alert" className="mt-2 text-sm text-[#b72e3f]">
                {form.fileError}
              </p>
            ) : null}
            {form.preview ? (
              <img
                src={form.preview}
                alt={t.evidencePreview}
                className="mt-3 max-h-52 w-full rounded-lg border object-contain"
              />
            ) : null}
          </div>
        </fieldset>
        {form.error ? (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {form.error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#e6ebf2] pt-4">
          <Button variant="secondary" disabled={form.isSubmitting} onClick={form.discardForm}>
            {t.cancel}
          </Button>
          <Button
            type="submit"
            loading={form.isSubmitting}
            disabled={
              !form.valid ||
              disabled ||
              eligible.isPending ||
              eligible.isError ||
              !eligible.data?.some((event) => event.id === form.eventId)
            }
          >
            <Send size={16} />
            {form.isSubmitting ? t.submitting : t.submitAppeal}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
