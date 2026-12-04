import type { ConductScoreRanking, ConductScoreStatus } from "@/types/conduct-score";

export type ScoreGapFilters = {
  semesterId: string;
  search?: string;
  facultyId?: string;
  majorId?: string;
  classId?: string;
  noFaculty?: boolean;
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

export type CriterionDemand = {
  criteriaId: string;
  title: string;
  maxPoints: number;
  studentsMissing: number;
  avgMissing: number;
  maxMissing: number;
  distribution: { low: number; medium: number; high: number };
  upcomingEvents: number;
  events: Array<{
    id: string;
    name: string;
    location: string;
    timeStart: string;
    points: number;
    capacity: number | null;
    registeredCount: number;
  }>;
  coveredStudents: number;
  shortStudents: number;
  suggestedPoints: number;
  suggestedCapacity: number;
};

export type ScoreGapDemand = {
  totalStudents: number;
  studentsWithGap: number;
  studentsShort: number;
  criteria: CriterionDemand[];
  byClass: Array<{
    classId: string;
    classCode: string;
    criteriaId: string;
    studentsMissing: number;
  }>;
  byFaculty: Array<{
    facultyId: string | null;
    facultyName: string | null;
    criteriaId: string;
    studentsMissing: number;
  }>;
};

export type ScoreGapGroupStudent = {
  studentId: string;
  studentCode: string;
  name: string;
  email: string;
  missing: number;
  registered: boolean;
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
};

export type ScoreGapGroup = {
  key: string;
  criterion: { id: string; title: string };
  event: ScoreGapGroupEvent;
  studentCount: number;
  pendingStudentCount: number;
  shortfall: number;
  students: ScoreGapGroupStudent[];
};
