import type { ConductScoreDetail } from "@/types/conduct-score";

export type ConductScoreEntry = NonNullable<ConductScoreDetail["score"]>["entries"][number];

export function currentConductScoreEntries(entries: ConductScoreEntry[]): ConductScoreEntry[] {
  const nonEventEntries = entries.filter((entry) => !entry.event);
  const eventEntries = new Map<string, ConductScoreEntry>();
  for (const entry of entries) {
    if (!entry.event) continue;
    const current = eventEntries.get(entry.event.id);
    if (current) current.points += entry.points;
    else eventEntries.set(entry.event.id, { ...entry });
  }
  const activeEvents = [...eventEntries.values()]
    .filter((entry) => entry.points > 0)
    .map((entry) => ({ ...entry, result: "ATTENDED", source: "EVENT" as const }));
  return [...nonEventEntries, ...activeEvents].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime() ||
      right.id.localeCompare(left.id),
  );
}
