import { pivotDemand } from "@/components/admin/score-gaps/demandPivot";
import type { ScoreGapDemand } from "@/types/score-gap";

export function demandPivotRows(data: ScoreGapDemand) {
  return {
    faculties: pivotDemand(data.byFaculty, (row) => ({
      id: row.facultyId,
      label: row.facultyName,
    })),
    classes: pivotDemand(data.byClass, (row) => ({ id: row.classId, label: row.classCode })),
  };
}
