import { prisma } from "@config/prisma";
import { facultyScope } from "@modules/conduct-score/services/conduct-score-access.service";
import { ApiError } from "@utils/ApiError";
import { t } from "../../../i18n";

export type FacultyKpiTargets = { maxPoorPercent: number; minFairOrAbovePercent: number };

/** Only used when the default row is missing (it is inserted by the migration). */
export const FALLBACK_KPI_TARGETS: FacultyKpiTargets = {
  maxPoorPercent: 5,
  minFairOrAbovePercent: 80,
};

const DEFAULT_ROW_ID = 1;

export type KpiTargetsConfig = {
  default: FacultyKpiTargets;
  faculties: Array<
    FacultyKpiTargets & {
      facultyId: string;
      facultyName: string;
      /** True when the faculty has its own targets instead of the default. */
      isOverride: boolean;
    }
  >;
};

/** Targets in force: the school-wide default and the per-faculty overrides by faculty id. */
export async function loadKpiTargets(): Promise<{
  defaults: FacultyKpiTargets;
  overrides: Map<string, FacultyKpiTargets>;
}> {
  const [defaults, overrides] = await Promise.all([
    prisma.kpiTargetDefault.findUnique({
      where: { id: DEFAULT_ROW_ID },
      select: { maxPoorPercent: true, minFairOrAbovePercent: true },
    }),
    prisma.facultyKpiTarget.findMany({
      select: { facultyId: true, maxPoorPercent: true, minFairOrAbovePercent: true },
    }),
  ]);
  return {
    defaults: defaults ?? FALLBACK_KPI_TARGETS,
    overrides: new Map(overrides.map(({ facultyId, ...targets }) => [facultyId, targets] as const)),
  };
}

/** Targets of every faculty the caller may see, with the default they fall back to. */
export async function getKpiTargetsConfig(userId: string): Promise<KpiTargetsConfig> {
  const scopeFacultyId = await facultyScope(userId);
  const [{ defaults, overrides }, faculties] = await Promise.all([
    loadKpiTargets(),
    prisma.faculty.findMany({
      where: scopeFacultyId ? { id: scopeFacultyId } : {},
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
  ]);
  return {
    default: defaults,
    faculties: faculties.map((faculty) => {
      const override = overrides.get(faculty.id);
      return {
        facultyId: faculty.id,
        facultyName: faculty.name,
        isOverride: override !== undefined,
        ...(override ?? defaults),
      };
    }),
  };
}

/**
 * Sets the school-wide default (`facultyId` null, only for users who manage every unit) or the
 * override of one faculty (users limited to a faculty may only change their own).
 */
export async function setKpiTargets(
  userId: string,
  facultyId: string | null,
  targets: FacultyKpiTargets,
): Promise<void> {
  const scopeFacultyId = await facultyScope(userId);
  if (facultyId === null) {
    if (scopeFacultyId) {
      throw new ApiError(403, t("scoreGap.defaultTargetsForbidden"), "KPI_DEFAULT_FORBIDDEN");
    }
    await prisma.kpiTargetDefault.upsert({
      where: { id: DEFAULT_ROW_ID },
      create: { id: DEFAULT_ROW_ID, ...targets },
      update: targets,
    });
    return;
  }
  await assertFacultyAccess(scopeFacultyId, facultyId);
  await prisma.facultyKpiTarget.upsert({
    where: { facultyId },
    create: { facultyId, ...targets },
    update: targets,
  });
}

/** Removes a faculty override so the faculty follows the default again. */
export async function resetFacultyKpiTargets(userId: string, facultyId: string): Promise<void> {
  const scopeFacultyId = await facultyScope(userId);
  await assertFacultyAccess(scopeFacultyId, facultyId);
  await prisma.facultyKpiTarget.deleteMany({ where: { facultyId } });
}

async function assertFacultyAccess(
  scopeFacultyId: string | undefined,
  facultyId: string,
): Promise<void> {
  if (scopeFacultyId && scopeFacultyId !== facultyId) {
    throw new ApiError(403, t("scoreGap.facultyOutOfScope"), "KPI_FACULTY_FORBIDDEN");
  }
  const faculty = await prisma.faculty.findUnique({
    where: { id: facultyId },
    select: { id: true },
  });
  if (!faculty) throw new ApiError(404, t("scoreGap.facultyNotFound"), "FACULTY_NOT_FOUND");
}
