export type CoverageStudent = { studentId: string; missing: number };

export type CoverageEvent = {
  id: string;
  points: number;
  /** Null when the event has no seat limit. */
  capacity: number | null;
  registeredCount: number;
};

export type Coverage = {
  /** Students who can reach the criterion maximum with the planned events. */
  coveredStudents: number;
  shortStudents: number;
  /** Points each student still lacks after the planned events; only students still short. */
  remaining: Array<{ studentId: string; points: number }>;
};

/**
 * Can the planned events of one criterion give each student the points they miss? Events a
 * student registered for count first. Free seats then go to the smallest gaps, so that as many
 * students as possible are covered, and a student takes only the seats needed to close the gap.
 * Seats left over go to the students who cannot be covered.
 */
export function coverCriterion(
  students: CoverageStudent[],
  events: CoverageEvent[],
  registrations: Set<string>,
): Coverage {
  const seats = new Map(
    events.map((event) => [
      event.id,
      event.capacity === null ? Infinity : Math.max(0, event.capacity - event.registeredCount),
    ]),
  );
  const byPoints = [...events].sort((a, b) => b.points - a.points);
  const open = students
    .map(({ studentId, missing }) => {
      const joined = byPoints.filter((event) => registrations.has(`${event.id}:${studentId}`));
      return {
        studentId,
        points: missing - joined.reduce((sum, event) => sum + event.points, 0),
        joined: new Set(joined.map((event) => event.id)),
      };
    })
    .filter((student) => student.points > 0)
    .sort((a, b) => a.points - b.points || a.studentId.localeCompare(b.studentId));

  const available = (joined: Set<string>) =>
    byPoints.filter((event) => !joined.has(event.id) && (seats.get(event.id) ?? 0) > 0);
  const take = (student: (typeof open)[number]) => {
    for (const event of available(student.joined)) {
      if (student.points <= 0) break;
      seats.set(event.id, (seats.get(event.id) ?? 0) - 1);
      student.points -= event.points;
    }
  };

  const uncovered = open.filter((student) => {
    const reachable = available(student.joined).reduce((sum, event) => sum + event.points, 0);
    if (reachable < student.points) return true;
    take(student);
    return false;
  });
  uncovered.forEach(take);

  const remaining = uncovered.map(({ studentId, points }) => ({ studentId, points }));
  return {
    coveredStudents: students.length - remaining.length,
    shortStudents: remaining.length,
    remaining,
  };
}
