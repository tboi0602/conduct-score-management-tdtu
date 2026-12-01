import { Router } from "express";
import { summary } from "@controllers/dashboard/dashboard.controller";
import {
  facultyKpi,
  kpiTargets,
  resetKpiTargets,
  updateKpiTargets,
} from "@controllers/score-gap/score-gap.controller";
import { authenticate, requirePermission } from "@middleware";
import { asyncHandler } from "@utils/asyncHandler";

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("dashboard.read"), asyncHandler(summary));
router.get("/faculty-kpi", requirePermission("dashboard.read"), asyncHandler(facultyKpi));
router.get("/faculty-kpi/targets", requirePermission("dashboard.read"), asyncHandler(kpiTargets));
router.put(
  "/faculty-kpi/targets",
  requirePermission("faculty-kpi.manage"),
  asyncHandler(updateKpiTargets),
);
router.delete(
  "/faculty-kpi/targets/:facultyId",
  requirePermission("faculty-kpi.manage"),
  asyncHandler(resetKpiTargets),
);
export { router as dashboardRoutes };
