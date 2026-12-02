import type { ConductScoreRanking, ConductScoreStatus } from "@/types/conduct-score";

export type ScoreGapFilters = {
  semesterId: string;
  search?: string;
  facultyId?: string;
  majorId?: string;
  classId?: string;
  ranking?: ConductScoreRanking;
  criteriaId?: string;
  target?: ConductScoreRanking;
  within?: number;
};

export type ScoreGapSort = "missing" | "score" | "code";

export type CriterionGap = {
  criteriaId: string;
  maxPoints: number;
  score: number;
  missing: number;
};

export type ScoreGapStudent = {
  student: {
    id: string;
    studentCode: string;
    name: string;
    email: string;
    class: { id: string; code: string; name: string } | null;
    major: string | null;
    faculty: string | null;
  };
  totalScore: number;
  ranking: ConductScoreRanking;
  status: ConductScoreStatus | null;
  totalMissing: number;
  pointsToTarget: number | null;
  criteria: CriterionGap[];
};

export type ScoreGapSummary = {
  totalStudents: number;
  studentsWithGap: number;
  byRanking: Record<ConductScoreRanking, number>;
  target: ConductScoreRanking;
  within: number;
  withinReach: number;
};

export type CriterionDemand = {
  criteriaId: string;
  title: string;
  maxPoints: number;
  studentsMissing: number;
  avgMissing: number;
  maxMissing: number;
  distribution: { low: number; medium: number; high: number };
  suggestedCapacity: number;
  suggestedPoints: number;
};

export type ScoreGapDemand = {
  totalStudents: number;
  studentsWithGap: number;
  criteria: CriterionDemand[];
  byFaculty: Array<{
    facultyId: string;
    facultyName: string;
    criteriaId: string;
    studentsMissing: number;
  }>;
  byClass: Array<{
    classId: string;
    classCode: string;
    facultyId: string | null;
    criteriaId: string;
    studentsMissing: number;
  }>;
};

export type ScoreGapGroupStudent = {
  studentId: string;
  studentCode: string;
  name: string;
  email: string;
  registeredEventIds: string[];
};

export type ScoreGapGroupEvent = {
  id: string;
  name: string;
  criteriaId: string;
  points: number;
  location: string;
  timeStart: string;
  timeEnd: string;
  capacity: number | null;
  remainingSlots: number | null;
  registrationOpen: boolean;
  requiresRegistration: boolean;
  pendingStudentCount: number;
  shortfall: number;
};

export type ScoreGapGroup = {
  key: string;
  criteria: Array<{ id: string; title: string }>;
  studentCount: number;
  students: ScoreGapGroupStudent[];
  events: ScoreGapGroupEvent[];
};
