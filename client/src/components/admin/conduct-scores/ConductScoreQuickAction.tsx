"use client";

import { useEffect, useState } from "react";
import { ConductScoreActionDialogs } from "@/components/admin/conduct-scores/ConductScoreActionDialogs";
import { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";

export type ConductScoreQuickActionType = "adjust" | "finalize" | "reopen";

/** Runs a table row action without opening the detail panel. Mount with a key per request. */
export function ConductScoreQuickAction({
  studentId,
  semesterId,
  type,
  onDone,
  onLoadError,
}: {
  studentId: string;
  semesterId: string;
  type: ConductScoreQuickActionType;
  onDone: () => void;
  onLoadError: () => void;
}) {
  const state = useConductScoreDetail(studentId, semesterId);
  const { adjustment, status } = state;
  const [started, setStarted] = useState(false);
  const loaded = Boolean(state.query.data);
  const failed = Boolean(state.error);
  const closed = !adjustment.open && !status.action;

  useEffect(() => {
    // The detail panel shows the load error together with a retry button.
    if (failed && !started) onLoadError();
    else if (loaded && !started) {
      // The form needs the criteria catalog, so it opens only after the detail arrives.
      if (type === "adjust") adjustment.openForm();
      else status.open(type);
      setStarted(true);
    } else if (started && closed) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, failed, started, closed]);

  return <ConductScoreActionDialogs state={state} />;
}
