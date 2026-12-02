import type { ConductScoreRanking } from "@/types/conduct-score";

export type KpiTargets = { maxPoorPercent: number; minFairOrAbovePercent: number };

export type KpiMetrics = {
  totalStudents: number;
  ratedStudents: number;
  byRanking: Record<ConductScoreRanking, number>;
  poorPercent: number;
  fairOrAbovePercent: number;
  meetsPoorTarget: boolean | null;
  meetsFairOrAboveTarget: boolean | null;
};

export type FacultyKpiRow = KpiMetrics & {
  facultyId: string;
  facultyCode: string;
  facultyName: string;
  targets: KpiTargets;
  isOverride: boolean;
};

export type FacultyKpi = {
  semesterId: string;
  defaultTargets: KpiTargets;
  overall: KpiMetrics;
  faculties: FacultyKpiRow[];
};
