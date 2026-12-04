import type { StudentReportFilter, UserFilters } from "@/types/admin";
import type { ConductScoreFilters } from "@/types/conduct-score";
import type {
  CriteriaFilters,
  EventFilters,
  OrganizerFilters,
  StudentEventFilters,
} from "@/types/events";
import type { ScoreGapFilters, ScoreGapSort } from "@/types/score-gap";

export const queryKeys = {
  events: {
    all: ["admin", "events"] as const,
    list: (filters: EventFilters) => ["admin", "events", "list", filters] as const,
    detail: (id: string) => ["admin", "events", "detail", id] as const,
    registrations: (id: string, search: string, status: string, page: number) =>
      ["admin", "events", id, "registrations", search, status, page] as const,
    studentOptions: (id: string, search: string) =>
      ["admin", "events", id, "student-options", search] as const,
  },
  studentEvents: {
    all: ["student", "events"] as const,
    listAll: ["student", "events", "list"] as const,
    mineAll: ["student", "events", "mine"] as const,
    recommendedAll: ["student", "events", "recommended"] as const,
    list: (filters: StudentEventFilters) => ["student", "events", "list", filters] as const,
    recommended: (filters: StudentEventFilters) =>
      ["student", "events", "recommended", filters] as const,
    detail: (id: string) => ["student", "events", "detail", id] as const,
    mine: (view: string) => ["student", "events", "mine", view] as const,
    organizerOptions: (type?: string, search?: string) =>
      ["student", "events", "organizer-options", type, search] as const,
    academicOptions: ["student", "events", "academic-options"] as const,
  },
  criteria: {
    all: ["admin", "criteria"] as const,
    list: (filters: CriteriaFilters) => ["admin", "criteria", "list", filters] as const,
  },
  semesters: {
    all: ["admin", "semesters"] as const,
    list: () => ["admin", "semesters", "list"] as const,
  },
  eventOptions: {
    criteria: ["admin", "event-options", "criteria"] as const,
    semesters: ["admin", "event-options", "semesters"] as const,
    organizers: ["admin", "event-options", "organizers"] as const,
    criteriaPage: (page: number, search?: string) =>
      ["admin", "event-options", "criteria", page, search] as const,
    semesterPage: (page: number, year?: string) =>
      [...queryKeys.eventOptions.semesters, page, year] as const,
    organizerPage: (page: number, search?: string, facultyId?: string, writableOnly = true) =>
      [...queryKeys.eventOptions.organizers, page, search, facultyId, writableOnly] as const,
  },
  organizers: {
    all: ["admin", "organizers"] as const,
    list: (filters: OrganizerFilters) => ["admin", "organizers", "list", filters] as const,
  },
  users: {
    all: ["admin", "users"] as const,
    list: (filters: UserFilters) => ["admin", "users", filters] as const,
    quickSearch: (filters: UserFilters, scoped: boolean) =>
      ["admin", "users", "quick-search", scoped, filters] as const,
  },
  roles: {
    all: ["admin", "roles"] as const,
  },
  permissions: {
    all: ["admin", "permissions"] as const,
  },
  academic: {
    options: ["admin", "academic", "options"] as const,
    all: ["admin", "academic"] as const,
    list: (kind: string, search?: string, facultyId?: string, majorId?: string) =>
      ["admin", "academic", kind, search, facultyId, majorId] as const,
  },
  auth: {
    me: ["auth", "me"] as const,
  },
  attendance: {
    qrAttempts: (userId: string) => ["student", "attendance", "qr-attempts", userId] as const,
    events: (search: string) => [...queryKeys.events.all, "attendance", search] as const,
    session: (eventId: string) => ["admin", "attendance", eventId, "session"] as const,
    qr: (eventId: string) => ["admin", "attendance", eventId, "qr"] as const,
    requestsAll: (eventId: string) => ["admin", "attendance", eventId, "requests"] as const,
    requests: (eventId: string, search: string, direction = "ALL") =>
      ["admin", "attendance", eventId, "requests", search, direction] as const,
    importBatch: (eventId: string, batchId?: string) =>
      ["admin", "attendance", eventId, "imports", batchId] as const,
    request: (requestId: string) => ["student", "attendance", "request", requestId] as const,
  },
  conductScores: {
    all: ["conduct-scores"] as const,
    list: (filters: ConductScoreFilters) => ["conduct-scores", "list", filters] as const,
    semesters: ["admin", "semesters", "conduct-score-options"] as const,
    criteria: ["admin", "criteria", "conduct-score-options"] as const,
    detail: (studentId: string, semesterId: string) =>
      ["conduct-scores", "detail", studentId, semesterId] as const,
    mine: (semesterId: string) => ["conduct-scores", "mine", semesterId] as const,
  },
  scoreGaps: {
    all: ["score-gaps"] as const,
    list: (filters: ScoreGapFilters, sort: ScoreGapSort) =>
      ["score-gaps", "list", filters, sort] as const,
    demand: (filters: ScoreGapFilters) => ["score-gaps", "demand", filters] as const,
    groups: (filters: ScoreGapFilters) => ["score-gaps", "groups", filters] as const,
  },
  facultyKpi: {
    all: ["faculty-kpi"] as const,
    semester: (semesterId: string) => ["faculty-kpi", semesterId] as const,
  },
  dashboardAll: ["admin", "dashboard"] as const,
  dashboard: (semesterId?: string) => ["admin", "dashboard", semesterId] as const,
  reports: {
    all: ["reports"] as const,
    students: (filters: StudentReportFilter) => ["reports", "students", filters] as const,
  },
  schedules: {
    weeks: (semesterId: string) => ["student", "schedules", semesterId, "week"] as const,
    all: ["student", "schedules"] as const,
    mine: (semesterId: string) => ["student", "schedules", semesterId] as const,
    week: (semesterId: string, weekStart: string) =>
      ["student", "schedules", semesterId, "week", weekStart] as const,
  },
  appeals: {
    all: ["appeals"] as const,
    mine: ["appeals", "mine"] as const,
    eligible: ["appeals", "eligible"] as const,
    managed: (status: string, search: string) => ["appeals", "managed", status, search] as const,
    pending: ["appeals", "managed", "PENDING"] as const,
  },
  notifications: {
    list: ["student", "notifications", "list"] as const,
    all: ["student", "notifications"] as const,
    mine: (page: number) => ["student", "notifications", page] as const,
  },
  warnings: { mine: ["student", "warnings", "mine"] as const },
};
