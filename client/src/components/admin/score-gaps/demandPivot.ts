export type PivotRow = { id: string; label: string; counts: Record<string, number> };

/** Turns `(owner, criterion, count)` rows into one row per owner with a count per criterion. */
export function pivotDemand<T extends { criteriaId: string; studentsMissing: number }>(
  rows: T[],
  owner: (row: T) => { id: string; label: string },
): PivotRow[] {
  const byId = new Map<string, PivotRow>();
  rows.forEach((row) => {
    const { id, label } = owner(row);
    const entry = byId.get(id) ?? { id, label, counts: {} };
    entry.counts[row.criteriaId] = row.studentsMissing;
    byId.set(id, entry);
  });
  return [...byId.values()];
}
