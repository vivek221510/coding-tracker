import { Router } from "express";

import {
  getMilestones,
  updateMilestone,
} from "../controllers/milestone.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", verifyJWT, getMilestones);

router.patch("/me", verifyJWT, updateMilestone);

export default router;
