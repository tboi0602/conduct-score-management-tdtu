import { Router } from "express";
import { summary } from "@controllers/dashboard/dashboard.controller";
import { facultyKpi } from "@controllers/score-gap/score-gap.controller";
import { authenticate, requirePermission } from "@middleware";
import { asyncHandler } from "@utils/asyncHandler";

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("dashboard.read"), asyncHandler(summary));
router.get("/faculty-kpi", requirePermission("dashboard.read"), asyncHandler(facultyKpi));
export { router as dashboardRoutes };
