import { Router } from "express";

import * as controller from "@controllers/score-gap/score-gap.controller";
import { authenticate, requirePermission } from "@middleware";
import { asyncHandler } from "@utils/asyncHandler";

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("conduct-score.read"), asyncHandler(controller.list));
router.get("/summary", requirePermission("conduct-score.read"), asyncHandler(controller.summary));
router.get("/demand", requirePermission("conduct-score.read"), asyncHandler(controller.demand));
router.get("/groups", requirePermission("conduct-score.read"), asyncHandler(controller.groups));
router.get(
  "/export",
  requirePermission("conduct-score.export"),
  asyncHandler(controller.exportReport),
);

export { router as scoreGapRoutes };
