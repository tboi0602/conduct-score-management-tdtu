import { authHttp } from "@/services/http";
import type { FacultyKpi, KpiTargets } from "@/types/faculty-kpi";

const BASE = "/api/v1/dashboard/faculty-kpi";

export const facultyKpiService = {
  get: (semesterId: string) =>
    authHttp<{ ok: true; data: FacultyKpi }>(`${BASE}?semesterId=${semesterId}`),
  /** `facultyId` null updates the school-wide default. */
  updateTargets: (facultyId: string | null, targets: KpiTargets) =>
    authHttp<{ ok: true }>(`${BASE}/targets`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ facultyId, ...targets }),
    }),
  resetTargets: (facultyId: string) =>
    authHttp<{ ok: true }>(`${BASE}/targets/${facultyId}`, { method: "DELETE" }),
};
