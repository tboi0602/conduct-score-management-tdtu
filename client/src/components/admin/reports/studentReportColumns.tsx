import type { ColumnDef } from "@/hooks/ui/useColumns";
import type { reportMessages } from "@/i18n/report-messages";
import type { StudentReport } from "@/types/admin";

type StudentReportRow = StudentReport["items"][number];

export function studentReportColumns(
  t: (typeof reportMessages)["vi" | "en"],
  showFaculty: boolean,
): ColumnDef<StudentReportRow>[] {
  return [
    {
      key: "studentCode",
      title: t.studentCode,
      minWidth: 120,
      render: (row) => <span className="font-mono">{row.studentCode}</span>,
    },
    {
      key: "name",
      title: t.name,
      minWidth: 190,
      render: (row) => (
        <span className="block max-w-72 whitespace-normal break-words font-semibold">
          {row.name}
        </span>
      ),
    },
    ...(showFaculty
      ? [
          {
            key: "faculty",
            title: t.faculty,
            minWidth: 180,
            render: (row: StudentReportRow) => (
              <span className="block max-w-64 whitespace-normal break-words">
                {row.facultyName ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    { key: "class", title: t.class, minWidth: 120, render: (row) => row.classCode },
    {
      key: "major",
      title: t.major,
      minWidth: 180,
      render: (row) => (
        <span className="block max-w-64 whitespace-normal break-words">{row.majorName}</span>
      ),
    },
    {
      key: "score",
      title: t.conductScore,
      width: 130,
      align: "center",
      render: (row) => (
        <span className="font-semibold text-[#154a9b]">{row.totalScore ?? "—"}</span>
      ),
    },
    {
      key: "ranking",
      title: t.rankingLabel,
      width: 140,
      render: (row) => t.ranks[row.ranking ?? "UNRATED"],
    },
  ];
}
