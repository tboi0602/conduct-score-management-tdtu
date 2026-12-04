import type { CheckInMode, ManagedEvent } from "@/types/events";

export type AttendanceDirection = "CHECK_IN" | "CHECK_OUT";
export type AttendanceScanStatus = "PENDING" | "ACCEPTED" | "REJECTED";
export type AttendanceSource =
  "STUDENT_QR" | "STAFF_BARCODE" | "MANUAL_ENTRY" | "BULK_IMPORT" | "REGISTERED" | "SYSTEM";
export type AttendanceImportResult = {
  id: string;
  eventId: string;
  status: "PROCESSING" | "PARTIALLY_QUEUED" | "COMPLETED" | "FAILED";
  requested: number;
  queued: number;
  processed: number;
  accepted: number;
  rejected: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  duplicateIdentifiers?: string[];
  invalidIdentifiers?: string[];
  notFoundIdentifiers?: string[];
  alreadyRecordedIdentifiers?: string[];
};
export type AttendanceSession = {
  id: string;
  eventId: string;
  direction: AttendanceDirection;
  status: "OPEN" | "CLOSED";
  radiusMeters: number;
  openedAt: string;
  closedAt: string | null;
};
export type StudentAttendanceAttempt = {
  found: boolean;
  request: {
    id: string;
    status: AttendanceScanStatus;
    rejectionReason: string | null;
    processedAt: string | null;
    direction: AttendanceDirection;
    event: { id: string; name: string; timeEnd: string };
  } | null;
};
export type AttendanceQr = {
  token: string;
  scanUrl: string;
  expiresAt: string;
  session: AttendanceSession;
  eventStart: string;
};
export type AttendanceRequest = {
  id: string;
  direction: AttendanceDirection;
  source: AttendanceSource;
  requestedStatus: "ATTENDED" | "LATE";
  status: AttendanceScanStatus;
  rejectionReason: string | null;
  processedAt: string | null;
  createdAt: string;
  student: { id: string; studentCode: string; user: { name: string; email: string } };
  attendanceRecord: { id: string; status: "ATTENDED" | "LATE" | "ABSENT" } | null;
  isRegistrationOnly?: boolean;
};
export type AttendanceEvent = ManagedEvent & { checkInMode: CheckInMode };
export type DashboardSummary = {
  scope: "GLOBAL" | "FACULTY";
  facultyId: string | null;
  semester: { id: string; year: number; type: "HK1" | "HK2" | "HK3" };
  totals: {
    students: number;
    faculties: number;
    classes: number;
    staff: number;
    events: { upcoming: number; ongoing: number; completed: number; total: number };
    registrations: number;
    attendanceRecords: number;
    absences: number;
    attendanceRate: number;
    averageScore: number;
    atRisk: number;
    draftScores: number;
    finalScores: number;
  };
  trend: Array<{ label: string; registrations: number; attendance: number }>;
  attendance: { attended: number; late: number; absent: number };
  rankings: Array<{ name: string; value: number }>;
  comparison: Array<{
    id: string;
    code: string;
    name: string;
    students: number;
    averageScore: number;
  }>;
  topEvents: Array<{
    id: string;
    name: string;
    deliveryMode: "OFFLINE" | "ONLINE";
    capacity: number | null;
    registrations: number;
    attendance: number;
  }>;
  faculties?: Array<{
    id: string;
    code: string;
    name: string;
    students: number;
    events: number;
    registrations: number;
    attendanceRecords: number;
    absences: number;
    attendanceRate: number;
  }>;
};
