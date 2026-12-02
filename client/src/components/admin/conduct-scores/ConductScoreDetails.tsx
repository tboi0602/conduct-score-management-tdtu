"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ManagementError } from "@/components/admin/ManagementFeedback";
import { ConductScoreAdjustmentPanel } from "@/components/admin/conduct-scores/ConductScoreAdjustmentPanel";
import { ConductScoreStatusCard } from "@/components/admin/conduct-scores/ConductScoreStatusCard";
import { ConductScoreReport } from "@/components/conduct-scores/ConductScoreReport";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import { extractServerErrorMessage } from "@/hooks/api/useApi";

export function ConductScoreDetails({
  studentId,
  semesterId,
}: {
  studentId: string;
  semesterId: string;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const state = useConductScoreDetail(studentId, semesterId);
  const { status } = state;
  const back = (
    <Link
      href={
        state.semesterId
          ? `/admin/conduct-scores?semesterId=${encodeURIComponent(state.semesterId)}`
          : "/admin/conduct-scores"
      }
      className="inline-flex items-center gap-2 text-sm font-semibold text-[#154a9b]"
    >
      <ArrowLeft size={16} />
      {t.back}
    </Link>
  );
  if (state.isLoading) return <PageLoadingSkeleton />;
  if (state.error)
    return (
      <div className="space-y-4">
        {back}
        <ManagementError
          error={state.error}
          message={extractServerErrorMessage(state.error, t.loadError)}
          fallback={t.loadError}
          retry={() => void state.retry()}
        />
      </div>
    );
  if (!state.semesterId)
    return (
      <section className="space-y-4">
        {back}
        <p
          role="status"
          className="rounded-xl border border-[#d7e1ed] bg-white p-5 text-sm text-[#52647d]"
        >
          {t.selectSemester}
        </p>
      </section>
    );
  if (!state.query.data) return null;
  return (
    <section aria-label={t.detailTitle} className="relative flex h-full min-w-0 overflow-hidden">
      <div className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto pr-1">
        {back}
        <ConductScoreStatusCard state={state} />
        <ConductScoreReport data={state.query.data} />
      </div>
      <ConductScoreAdjustmentPanel state={state.adjustment} />
      <ConfirmDialog
        open={Boolean(status.action)}
        onClose={status.close}
        onConfirm={() => void status.confirm()}
        title={status.action === "finalize" ? t.finalize : t.reopen}
        subject={status.action === "finalize" ? t.confirmFinalize : t.confirmReopen}
        description={status.action === "finalize" ? t.finalizeWarning : t.reopenWarning}
        confirmLabel={status.action === "finalize" ? t.finalize : t.reopen}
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
    </section>
  );
}
