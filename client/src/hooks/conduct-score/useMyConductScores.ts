"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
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

const localDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function useMyConductScores() {
  const [semesterId, setSemesterId] = useState("");
  const semesters = useQuery({
    queryKey: queryKeys.semesters.list({}),
    queryFn: () => semesterService.list(1, 100),
    staleTime: 10 * 60_000,
  });
  useEffect(() => {
    if (semesterId || !semesters.data?.data.length) return;
    const today = localDate();
    const activeSemester = semesters.data.data.find(
      (semester) =>
        semester.startDate.slice(0, 10) <= today && today <= semester.endDate.slice(0, 10),
    );
    setSemesterId((activeSemester ?? semesters.data.data[0]).id);
  }, [semesterId, semesters.data]);
  const score = useMyConductScore(semesterId);
  return { semesterId, setSemesterId, semesters, score };
}
