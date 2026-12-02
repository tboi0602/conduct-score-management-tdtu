import type { Semester } from "@/types/events";

type SemesterRange = Pick<Semester, "id" | "startDate" | "endDate">;

export function selectDefaultSemester<T extends SemesterRange>(
  semesters: readonly T[],
  now = new Date(),
): T | undefined {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  // Semester boundaries are calendar dates, including the entire final day.
  const current = semesters
    .filter((semester) => {
      const start = semester.startDate.slice(0, 10);
      const end = semester.endDate.slice(0, 10);
      return start <= today && today <= end;
    })
    .sort((left, right) => right.startDate.localeCompare(left.startDate))[0];

  return (
    current ??
    semesters
      .filter((semester) => semester.endDate.slice(0, 10) < today)
      .sort((left, right) => right.endDate.localeCompare(left.endDate))[0]
  );
}
