import type { reportMessages } from "@/i18n/report-messages";
import type { StudentReport } from "@/types/admin";

type ReportLabels = (typeof reportMessages)["vi" | "en"];
type ReportRow = StudentReport["items"][number];

// Excel runs a cell starting with these characters as a formula.
const formulaStarts = ["=", "+", "-", "@", String.fromCharCode(9), String.fromCharCode(13)];
const byteOrderMark = String.fromCharCode(0xfeff);
const lineBreak = String.fromCharCode(13, 10);

function csvCell(value: string | number): string {
  const risky = typeof value === "string" && formulaStarts.includes(value.charAt(0));
  const text = risky ? `'${value}` : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function createStudentReportCsv(rows: ReportRow[], columnKeys: string[], t: ReportLabels) {
  const columns: Record<string, [string, (student: ReportRow) => string | number]> = {
    studentCode: [t.studentCode, (student) => student.studentCode],
    name: [t.name, (student) => student.name],
    faculty: [t.faculty, (student) => student.facultyName ?? "—"],
    class: [t.class, (student) => student.classCode],
    major: [t.major, (student) => student.majorName],
    score: [t.conductScore, (student) => student.totalScore ?? ""],
    ranking: [t.rankingLabel, (student) => t.ranks[student.ranking ?? "UNRATED"]],
  };
  const visible = columnKeys.flatMap((key) => (columns[key] ? [columns[key]] : []));
  const table = [
    visible.map(([title]) => title),
    ...rows.map((student) => visible.map(([, value]) => value(student))),
  ];
  return byteOrderMark + table.map((row) => row.map(csvCell).join(",")).join(lineBreak);
}
