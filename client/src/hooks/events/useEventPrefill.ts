"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { EventReference } from "@/hooks/events/useEventOptions";

export type EventPrefill = {
  criteria: EventReference;
  semester: EventReference | null;
  points: number;
  capacity: number;
};

const PARAMS = ["newCriteria", "newSemester", "newPoints", "newCapacity"];

/** Opens the create form pre-filled when event planning links here with `new*` parameters. */
export function useEventPrefill({
  criteria,
  semesters,
  enabled,
  onReady,
}: {
  criteria: EventReference[];
  semesters: EventReference[];
  enabled: boolean;
  onReady: () => void;
}) {
  const params = useSearchParams();
  const [prefill, setPrefill] = useState<EventPrefill | null>(null);
  const handled = useRef(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const criteriaId = params.get("newCriteria");
    if (!enabled || handled.current || !criteriaId || !criteria.length || !semesters.length) return;
    const criterion = criteria.find((item) => item.id === criteriaId);
    if (!criterion) return;
    handled.current = true;
    setPrefill({
      criteria: criterion,
      semester: semesters.find((item) => item.id === params.get("newSemester")) ?? null,
      points: Number(params.get("newPoints")) || 0,
      capacity: Number(params.get("newCapacity")) || 1,
    });
    const url = new URL(window.location.href);
    PARAMS.forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(null, "", url.pathname + url.search);
    onReadyRef.current();
  }, [criteria, enabled, params, semesters]);

  return { prefill, clearPrefill: () => setPrefill(null) };
}
