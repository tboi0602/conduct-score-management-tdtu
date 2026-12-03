"use client";

import { ConductScoreAdjustmentPanel } from "@/components/admin/conduct-scores/ConductScoreAdjustmentPanel";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Textarea } from "@/components/ui/Textarea";
import type { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

/** Adjustment form and finalize/reopen confirmation for one student's score. */
export function ConductScoreActionDialogs({
  state,
}: {
  state: ReturnType<typeof useConductScoreDetail>;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const { status, adjustment } = state;
  const title = status.action === "finalize" ? t.finalize : t.reopen;
  return (
    <>
      <ConductScoreAdjustmentPanel state={adjustment} />
      <ConfirmDialog
        open={Boolean(status.action)}
        onClose={status.close}
        onConfirm={() => void status.confirm()}
        title={title}
        subject={status.action === "finalize" ? t.confirmFinalize : t.confirmReopen}
        description={status.action === "finalize" ? t.finalizeWarning : t.reopenWarning}
        confirmLabel={title}
        pending={status.isSaving}
        pendingLabel={t.saving}
        confirmDisabled={!status.valid}
        error={status.error}
      >
        {status.action === "reopen" ? (
          <>
            <Textarea
              label={t.reopenReason}
              value={status.reason}
              onChange={(event) => status.setReason(event.target.value)}
              disabled={status.isSaving}
              minLength={5}
              maxLength={500}
              required
              placeholder={t.reopenReasonPlaceholder}
              rows={3}
            />
            <p className="mt-2 text-xs text-[#718096]">{t.reopenReasonHint}</p>
          </>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
