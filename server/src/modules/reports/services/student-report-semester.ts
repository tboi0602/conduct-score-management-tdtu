import { prisma } from "@config/prisma";

const semesterFields = { id: true, year: true, type: true } as const;

export async function findStudentReportSemester(requestedId?: string, now = new Date()) {
  if (requestedId) {
    return prisma.semester.findUnique({ where: { id: requestedId }, select: semesterFields });
  }

  // Semester boundaries are database calendar dates, including the entire final day.
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const today = new Date(`${date}T00:00:00.000Z`);
  const current = await prisma.semester.findFirst({
    where: { startDate: { lte: today }, endDate: { gte: today } },
    orderBy: [{ startDate: "desc" }, { id: "asc" }],
    select: semesterFields,
  });
  return (
    current ??
    prisma.semester.findFirst({
      where: { endDate: { lt: today } },
      orderBy: [{ endDate: "desc" }, { id: "asc" }],
      select: semesterFields,
    })
  );
}
