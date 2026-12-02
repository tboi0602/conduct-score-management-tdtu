import { Prisma } from "@prisma/client";

import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { decorateEvent } from "@modules/events/services/student-event-discovery.service";
import { scoreGapCtes } from "@modules/score-gap/queries/score-gap-scope.query";
import {
  assembleGroups,
  missingCriteriaIds,
  type GroupStudentInput,
  type ScoreGapGroup,
} from "@modules/score-gap/services/score-gap-groups.assemble";
import type { ScoreGapFilters } from "@modules/score-gap/types";
import { ApiError } from "@utils/ApiError";
import { t } from "../../../i18n";

export type {
  GroupEvent,
  GroupStudent,
  ScoreGapGroup,
} from "@modules/score-gap/services/score-gap-groups.assemble";

/** Most students one grouping may cover; larger scopes must be narrowed by filter. */
export const GROUP_STUDENT_LIMIT = 5_000;
const GROUP_EVENT_LIMIT = 300;

/**
 * Groups students by the set of criteria they still miss and, for each group, lists the
 * upcoming events of those criteria with how many students still need an invitation. It only
 * proposes; nothing is registered or sent.
 */
export async function getScoreGapGroups(
  userId: string,
  filters: ScoreGapFilters,
): Promise<ScoreGapGroup[]> {
  const scopeFacultyId = await facultyScope(userId);
  const students = await prisma.$queryRaw<GroupStudentInput[]>(Prisma.sql`
    WITH ${scoreGapCtes(scopeFacultyId, filters)}
    SELECT "studentId", "studentCode", "name", "email", "criteria"
    FROM per_student
    ORDER BY "studentCode" ASC
    LIMIT ${GROUP_STUDENT_LIMIT + 1}
  `);
  if (students.length > GROUP_STUDENT_LIMIT) {
    throw new ApiError(
      400,
      t("scoreGap.groupsTooLarge", { max: GROUP_STUDENT_LIMIT }),
      "SCORE_GAP_GROUPS_TOO_LARGE",
    );
  }
  if (!students.length) return [];

  const criteriaIds = [...new Set(students.flatMap(missingCriteriaIds))];
  const [criteria, events] = await Promise.all([
    prisma.criteria.findMany({
      where: { id: { in: criteriaIds } },
      select: { id: true, title: true },
    }),
    prisma.event.findMany({
      where: {
        semesterId: filters.semesterId,
        criteriaId: { in: criteriaIds },
        timeEnd: { gt: new Date() },
      },
      select: {
        id: true,
        name: true,
        criteriaId: true,
        points: true,
        location: true,
        deliveryMode: true,
        timeStart: true,
        timeEnd: true,
        capacity: true,
        registeredCount: true,
        registrationStart: true,
        registrationEnd: true,
      },
      orderBy: [{ timeStart: "asc" }, { id: "asc" }],
      take: GROUP_EVENT_LIMIT,
    }),
  ]);
  const registrations = events.length
    ? await prisma.eventRegistration.findMany({
        where: {
          status: "REGISTERED",
          eventId: { in: events.map((event) => event.id) },
          studentId: { in: students.map((student) => student.studentId) },
        },
        select: { eventId: true, studentId: true },
      })
    : [];

  return assembleGroups(
    students,
    events.map((event) => {
      const decorated = decorateEvent(event);
      return {
        id: event.id,
        name: event.name,
        criteriaId: event.criteriaId,
        points: event.points,
        location: event.location,
        deliveryMode: event.deliveryMode,
        timeStart: event.timeStart,
        timeEnd: event.timeEnd,
        capacity: event.capacity,
        remainingSlots: decorated.remainingSlots,
        registrationOpen: decorated.registrationOpen,
        requiresRegistration: decorated.requiresRegistration,
      };
    }),
    registrations,
    criteria,
  );
}
