import { describe, expect, it } from "vitest";

import {
  assembleGroups,
  type GroupEventInput,
  type GroupStudentInput,
} from "../../src/modules/score-gap/services/score-gap-groups.assemble";

const student = (code: string, missing: Record<string, number>): GroupStudentInput => ({
  studentId: `id-${code}`,
  studentCode: code,
  name: `Name ${code}`,
  email: `${code}@example.com`,
  criteria: Object.entries(missing).map(([criteriaId, gap]) => ({
    criteriaId,
    maxPoints: 20,
    score: 20 - gap,
    missing: gap,
  })),
});

const event = (id: string, criteriaId: string, remainingSlots: number | null): GroupEventInput => ({
  id,
  name: `Event ${id}`,
  criteriaId,
  points: 10,
  location: "Hall",
  deliveryMode: "OFFLINE",
  timeStart: new Date("2030-01-01T08:00:00Z"),
  timeEnd: new Date("2030-01-01T10:00:00Z"),
  capacity: remainingSlots,
  remainingSlots,
  registrationOpen: true,
  requiresRegistration: true,
});

const criteria = [
  { id: "c1", title: "Criterion 1" },
  { id: "c2", title: "Criterion 2" },
];

describe("assembleGroups", () => {
  it("groups students by the set of criteria they miss, largest group first", () => {
    const groups = assembleGroups(
      [
        student("A", { c1: 5, c2: 0 }),
        student("B", { c1: 8, c2: 0 }),
        student("C", { c1: 3, c2: 4 }),
      ],
      [],
      [],
      criteria,
    );
    expect(groups.map((group) => [group.key, group.studentCount])).toEqual([
      ["c1", 2],
      ["c1,c2", 1],
    ]);
    expect(groups[1].criteria.map((item) => item.title)).toEqual(["Criterion 1", "Criterion 2"]);
  });

  it("skips students who miss nothing", () => {
    expect(assembleGroups([student("A", { c1: 0, c2: 0 })], [], [], criteria)).toEqual([]);
  });

  it("matches only events of the group's criteria", () => {
    const [group] = assembleGroups(
      [student("A", { c1: 5, c2: 0 })],
      [event("e1", "c1", 10), event("e2", "c2", 10)],
      [],
      criteria,
    );
    expect(group.events.map((item) => item.id)).toEqual(["e1"]);
  });

  it("excludes registered students from the pending count", () => {
    const [group] = assembleGroups(
      [student("A", { c1: 5 }), student("B", { c1: 5 }), student("C", { c1: 5 })],
      [event("e1", "c1", 10)],
      [{ eventId: "e1", studentId: "id-A" }],
      criteria,
    );
    expect(group.events[0].pendingStudentCount).toBe(2);
    expect(group.students.find((item) => item.studentCode === "A")?.registeredEventIds).toEqual([
      "e1",
    ]);
    expect(group.students.find((item) => item.studentCode === "B")?.registeredEventIds).toEqual([]);
  });

  it("reports the seat shortfall, and none for unlimited events", () => {
    const [group] = assembleGroups(
      [student("A", { c1: 5 }), student("B", { c1: 5 }), student("C", { c1: 5 })],
      [event("limited", "c1", 2), event("unlimited", "c1", null)],
      [],
      criteria,
    );
    const byId = Object.fromEntries(group.events.map((item) => [item.id, item]));
    expect(byId.limited.shortfall).toBe(1);
    expect(byId.unlimited.shortfall).toBe(0);
  });

  it("does not expose the per-criterion detail on students", () => {
    const [group] = assembleGroups([student("A", { c1: 5 })], [], [], criteria);
    expect(group.students[0]).not.toHaveProperty("criteria");
  });
});
