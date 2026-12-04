"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ManagementError } from "@/components/admin/ManagementFeedback";
import { ConductScoreActionDialogs } from "@/components/admin/conduct-scores/ConductScoreActionDialogs";
import { ConductScoreDetailActions } from "@/components/admin/conduct-scores/ConductScoreDetailActions";
import { ConductScorePanelReport } from "@/components/admin/conduct-scores/ConductScorePanelReport";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

export function ConductScoreDetailDrawer({
  studentId,
  semesterId,
  onClose,
}: {
  studentId: string;
  semesterId: string;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const state = useConductScoreDetail(studentId, semesterId);
  const { status, adjustment } = state;
  const student = state.query.data?.student;

  function renderContent() {
    if (state.error)
      return (
        <ManagementError
          error={state.error}
          message={extractServerErrorMessage(state.error, t.loadError)}
          fallback={t.loadError}
          retry={() => void state.retry()}
        />
      );
    if (state.isLoading) return <PageLoadingSkeleton />;
    if (!state.query.data)
      return (
        <p role="status" className="text-sm text-[#52647d]">
          {t.selectSemester}
        </p>
      );
    return <ConductScorePanelReport data={state.query.data} />;
  }

  const hasActions = !state.error && (state.canAdjust || state.canFinalize || state.canReopen);

  return (
    <>
      <OpsDetailDrawer
        // The adjustment form takes this panel's place until it is saved or cancelled.
        open={Boolean(studentId) && !adjustment.open}
        onClose={() => {
          // Escape on the confirm dialog must not also close the panel behind it.
          if (!status.action) onClose();
        }}
        title={t.detailTitle}
        subtitle={student ? `${student.user.name} · ${student.studentCode}` : undefined}
        storageKey="ops.drawer.width.conductScoreStudent"
        defaultWidth={680}
        fullWidthOnMobile
        prominentSubtitle
        footer={hasActions ? <ConductScoreDetailActions state={state} /> : undefined}
      >
        {renderContent()}
      </OpsDetailDrawer>
      <ConductScoreActionDialogs state={state} />
    </>
  );
}
