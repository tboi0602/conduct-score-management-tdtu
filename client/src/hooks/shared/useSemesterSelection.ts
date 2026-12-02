"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { semesterService } from "@/services/events";

/** Semester picker state; falls back to the first (default) semester until the user chooses. */
export function useSemesterSelection(initial = "") {
  const [chosen, setSemesterId] = useState(initial);
  const semesters = useQuery({
    queryKey: queryKeys.semesters.list(),
    queryFn: () => semesterService.list(1, 100),
    staleTime: 10 * 60_000,
  });
  const items = semesters.data?.data ?? [];
  return {
    semesterId: chosen || items[0]?.id || "",
    setSemesterId,
    semesterOptions: items.map((item) => ({
      value: item.id,
      label: `${item.type} · ${item.year}`,
    })),
  };
}
