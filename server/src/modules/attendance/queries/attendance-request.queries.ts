import { AttendanceDirection, Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { managedEvent } from "@modules/attendance/services/attendance-session.service";
import type { EventAccess } from "@services/events/event-access.service";
import { ApiError } from "@utils/ApiError";
import { createPaginationMeta, type PaginationParams } from "@utils/pagination";
export async function getMyRequest(userId: string, requestId: string) {
  const item = await prisma.attendanceScanRequest.findFirst({
    where: { id: requestId, student: { userId } },
    select: {
      id: true,
      status: true,
      rejectionReason: true,
      processedAt: true,
      eventId: true,
      direction: true,
    },
  });
  if (!item) throw new ApiError(404, "Attendance request not found");
  return item;
}

export async function listRequests(
  access: EventAccess,
  eventId: string,
  params: PaginationParams,
  search?: string,
  direction?: AttendanceDirection,
) {
  await managedEvent(eventId, access);
  // Records are the source of truth: approved appeals and seeded data have no scan request.
  const where: Prisma.AttendanceRecordWhereInput = {
    eventId,
    direction,
    status: { in: ["ATTENDED", "LATE"] },
    OR: search
      ? [
          { student: { studentCode: { contains: search, mode: "insensitive" } } },
          { student: { user: { name: { contains: search, mode: "insensitive" } } } },
          { student: { user: { email: { contains: search, mode: "insensitive" } } } },
        ]
      : undefined,
  };
  const [total, records] = await prisma.$transaction([
    prisma.attendanceRecord.count({ where }),
    prisma.attendanceRecord.findMany({
      where,
      select: {
        id: true,
        direction: true,
        status: true,
        timeChecking: true,
        createdAt: true,
        scanRequest: {
          select: { source: true, rejectionReason: true, processedAt: true, createdAt: true },
        },
        student: {
          select: { id: true, studentCode: true, user: { select: { name: true, email: true } } },
        },
      },
      orderBy: [
        { timeChecking: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
        { id: "desc" },
      ],
      skip: params.skip,
      take: params.limit,
    }),
  ]);
  return {
    items: records.map(({ scanRequest, ...record }) => {
      const recordedAt = record.timeChecking ?? record.createdAt;
      return {
        id: record.id,
        direction: record.direction,
        source: scanRequest?.source ?? "SYSTEM",
        requestedStatus: record.status,
        status: "ACCEPTED" as const,
        rejectionReason: scanRequest?.rejectionReason ?? null,
        processedAt: scanRequest?.processedAt ?? recordedAt,
        createdAt: scanRequest?.createdAt ?? recordedAt,
        attendanceRecord: { id: record.id, status: record.status },
        student: record.student,
      };
    }),
    pagination: createPaginationMeta(total, params),
  };
}
