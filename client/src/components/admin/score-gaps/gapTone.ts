/** Cell color by how many points are missing; same bands as the demand report. */
export function gapToneClass(missing: number): string {
  if (missing > 10) return "bg-red-100 text-red-800";
  if (missing > 5) return "bg-orange-100 text-orange-800";
  return "bg-amber-50 text-amber-700";
}
