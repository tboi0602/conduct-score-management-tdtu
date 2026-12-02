"use client";

import { LockKeyhole, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

export function ConductScoreDetailActions({
  state,
}: {
  state: ReturnType<typeof useConductScoreDetail>;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  return (
    <>
      {state.canReopen ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={state.busy}
          onClick={() => state.status.open("reopen")}
        >
          <RotateCcw size={14} />
          {t.reopen}
        </Button>
      ) : null}
      {state.canFinalize ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={state.busy || state.adjustment.open}
          onClick={() => state.status.open("finalize")}
        >
          <LockKeyhole size={14} />
          {t.finalize}
        </Button>
      ) : null}
      {state.canAdjust ? (
        <Button
          size="sm"
          disabled={state.busy || Boolean(state.status.action)}
          onClick={state.adjustment.openForm}
        >
          <Plus size={14} />
          {t.adjustment}
        </Button>
      ) : null}
    </>
  );
}
