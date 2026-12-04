import type { EventDeliveryMode } from "@prisma/client";

import type { CriterionGap } from "@modules/score-gap/types";

export type GroupStudentInput = {
  studentId: string;
  studentCode: string;
  name: string;
  email: string;
  criteria: CriterionGap[];
};

export type GroupEvent = {
  id: string;
  name: string;
  criteriaId: string;
  points: number;
  location: string;
  deliveryMode: EventDeliveryMode;
  timeStart: Date;
  timeEnd: Date;
  capacity: number | null;
  /** Null when the event has no seat limit or needs no registration. */
  remainingSlots: number | null;
  registrationOpen: boolean;
  requiresRegistration: boolean;
};

export type GroupStudent = Omit<GroupStudentInput, "criteria"> & {
  /** Points still missing on the criterion of the group's event. */
  missing: number;
  registered: boolean;
};

export type ScoreGapGroup = {
  key: string;
  criterion: { id: string; title: string };
  event: GroupEvent;
  studentCount: number;
  /** Students still to be invited (not registered yet). */
  pendingStudentCount: number;
  /** Pending students beyond the remaining seats; 0 when everyone fits. */
  shortfall: number;
  students: GroupStudent[];
};

export function missingCriteriaIds(student: GroupStudentInput): string[] {
  return student.criteria.filter((item) => item.missing > 0).map((item) => item.criteriaId);
}

/**
 * Pure grouping step: events keep their order, each with the students missing points on its
 * criterion, largest gap first. Events nobody needs are left out.
 */
export function assembleGroups(
  students: GroupStudentInput[],
  events: GroupEvent[],
  registrations: Array<{ eventId: string; studentId: string }>,
  criteria: Array<{ id: string; title: string }>,
): ScoreGapGroup[] {
  const registered = new Set(registrations.map((item) => `${item.eventId}:${item.studentId}`));
  const titleById = new Map(criteria.map((item) => [item.id, item.title]));

  return events.flatMap((event) => {
    const members = students
      .flatMap(({ criteria: gaps, ...student }): GroupStudent[] => {
        const missing = gaps.find((item) => item.criteriaId === event.criteriaId)?.missing ?? 0;
        return missing > 0
          ? [
              {
                ...student,
                missing,
                registered: registered.has(`${event.id}:${student.studentId}`),
              },
            ]
          : [];
      })
      .sort((a, b) => b.missing - a.missing || a.studentCode.localeCompare(b.studentCode));
    if (!members.length) return [];
    const pendingStudentCount = members.filter((student) => !student.registered).length;
    return [
      {
        key: event.id,
        criterion: {
          id: event.criteriaId,
          title: titleById.get(event.criteriaId) ?? event.criteriaId,
        },
        event,
        studentCount: members.length,
        pendingStudentCount,
        shortfall:
          event.remainingSlots === null
            ? 0
            : Math.max(0, pendingStudentCount - event.remainingSlots),
        students: members,
      },
    ];
  });
}
