import { Router } from "express";

import * as controller from "@controllers/score-gap/score-gap.controller";
import { authenticate, requirePermission } from "@middleware";
import { asyncHandler } from "@utils/asyncHandler";

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("conduct-score.read"), asyncHandler(controller.list));
router.get("/summary", requirePermission("conduct-score.read"), asyncHandler(controller.summary));

export { router as scoreGapRoutes };
