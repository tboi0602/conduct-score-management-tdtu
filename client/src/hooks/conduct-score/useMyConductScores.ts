"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { selectDefaultSemester } from "@/lib/semester-selection";
import { conductScoreService } from "@/services/conduct-scores";
import { semesterService } from "@/services/events";

export function useMyConductScore(semesterId: string) {
  return useQuery({
    queryKey: queryKeys.conductScores.mine(semesterId),
    queryFn: () => conductScoreService.mine(semesterId).then((response) => response.data),
    enabled: Boolean(semesterId),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useMyConductScores() {
  const [semesterId, setSemesterId] = useState("");
  const semesters = useQuery({
    queryKey: queryKeys.semesters.list({}),
    queryFn: () => semesterService.list(1, 100),
    staleTime: 10 * 60_000,
  });
  useEffect(() => {
    if (semesterId || !semesters.data?.data.length) return;
    setSemesterId(selectDefaultSemester(semesters.data.data)?.id ?? "");
  }, [semesterId, semesters.data]);
  const score = useMyConductScore(semesterId);
  return { semesterId, setSemesterId, semesters, score };
}
