import type { reportMessages } from "@/i18n/report-messages";
import type { StudentReport } from "@/types/admin";

type ReportLabels = (typeof reportMessages)["vi" | "en"];

function csvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function createStudentReportCsv(
  rows: StudentReport["items"],
  showFaculty: boolean,
  t: ReportLabels,
) {
  const headers = [
    t.studentCode,
    t.name,
    ...(showFaculty ? [t.faculty] : []),
    t.class,
    t.major,
    t.conductScore,
    t.rankingLabel,
  ];
  const table = [
    headers,
    ...rows.map((student) => [
      student.studentCode,
      student.name,
      ...(showFaculty ? [student.facultyName ?? "—"] : []),
      student.classCode,
      student.majorName,
      student.totalScore === null ? "" : student.totalScore,
      student.ranking ? t.ranks[student.ranking] : t.ranks.UNRATED,
    ]),
  ];
  return `\ufeff${table.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
}
