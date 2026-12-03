"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { selectDefaultSemester } from "@/lib/semester-selection";
import { semesterService } from "@/services/events";

/** Semester picker state, defaulting to the same semester as the conduct score screens. */
export function useSemesterSelection(initial = "", enabled = true) {
  const [chosen, setSemesterId] = useState(initial);
  const semesters = useQuery({
    queryKey: queryKeys.conductScores.semesters,
    queryFn: semesterService.options,
    staleTime: 10 * 60_000,
    enabled,
  });
  const items = semesters.data?.data ?? [];
  const semesterId = chosen || selectDefaultSemester(items)?.id || "";
  return {
    semesters,
    semesterId,
    setSemesterId,
    semesterOptions: items.map((item) => ({
      value: item.id,
      label: `${item.type} · ${item.year}`,
    })),
    /** Set once loading finished without a semester to show; null otherwise. */
    semesterIssue:
      semesterId || semesters.isPending ? null : { error: semesters.error, count: items.length },
  };
}

export type SemesterIssue = ReturnType<typeof useSemesterSelection>["semesterIssue"];
