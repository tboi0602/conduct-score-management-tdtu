import type { EventDeliveryMode } from "@prisma/client";

import type { CriterionGap } from "@modules/score-gap/types";

export type GroupStudentInput = {
  studentId: string;
  studentCode: string;
  name: string;
  email: string;
  criteria: CriterionGap[];
};

export type GroupEventInput = {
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
  /** Matching events this student is already registered for. */
  registeredEventIds: string[];
};

export type GroupEvent = GroupEventInput & {
  /** Students of the group still to be invited (not registered yet). */
  pendingStudentCount: number;
  /** Pending students beyond the remaining seats; 0 when everyone fits. */
  shortfall: number;
};

export type ScoreGapGroup = {
  key: string;
  criteria: Array<{ id: string; title: string }>;
  studentCount: number;
  students: GroupStudent[];
  events: GroupEvent[];
};

/** Students missing the same set of criteria share one message, so they form one group. */
export function missingCriteriaKey(student: GroupStudentInput): string {
  return missingCriteriaIds(student).sort().join(",");
}

export function missingCriteriaIds(student: GroupStudentInput): string[] {
  return student.criteria.filter((item) => item.missing > 0).map((item) => item.criteriaId);
}

/**
 * Pure grouping step: one group per set of missing criteria, each with the events of those
 * criteria, which of its students are already registered, and the seat shortfall.
 */
export function assembleGroups(
  students: GroupStudentInput[],
  events: GroupEventInput[],
  registrations: Array<{ eventId: string; studentId: string }>,
  criteria: Array<{ id: string; title: string }>,
): ScoreGapGroup[] {
  const registeredByStudent = new Map<string, Set<string>>();
  for (const { studentId, eventId } of registrations) {
    const set = registeredByStudent.get(studentId) ?? new Set<string>();
    set.add(eventId);
    registeredByStudent.set(studentId, set);
  }
  const titleById = new Map(criteria.map((item) => [item.id, item.title]));
  const byKey = new Map<string, GroupStudentInput[]>();
  for (const student of students) {
    const key = missingCriteriaKey(student);
    if (!key) continue;
    byKey.set(key, [...(byKey.get(key) ?? []), student]);
  }

  return [...byKey.entries()]
    .map(([key, members]): ScoreGapGroup => {
      const ids = key.split(",");
      const matching = events.filter((event) => ids.includes(event.criteriaId));
      const groupStudents = members.map(({ criteria: _criteria, ...member }): GroupStudent => ({
        ...member,
        registeredEventIds: matching
          .filter((event) => registeredByStudent.get(member.studentId)?.has(event.id))
          .map((event) => event.id),
      }));
      return {
        key,
        criteria: ids.map((id) => ({ id, title: titleById.get(id) ?? id })),
        studentCount: groupStudents.length,
        students: groupStudents,
        events: matching.map((event): GroupEvent => {
          const pendingStudentCount = groupStudents.filter(
            (student) => !student.registeredEventIds.includes(event.id),
          ).length;
          return {
            ...event,
            pendingStudentCount,
            shortfall:
              event.remainingSlots === null
                ? 0
                : Math.max(0, pendingStudentCount - event.remainingSlots),
          };
        }),
      };
    })
    .sort((a, b) => b.studentCount - a.studentCount || a.key.localeCompare(b.key));
}
