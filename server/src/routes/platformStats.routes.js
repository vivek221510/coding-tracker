import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import rateLimiter from "../middlewares/rateLimiter.middleware.js";

import {
  syncCodechefStats,
  syncCodeforcesStats,
  syncLeetcodeStats,
} from "../controllers/platformStats.controller.js";
import { getMyStats } from "../controllers/platformStats.controller.js";

const router = Router();

router.post(
  "/sync/codeforces",
  verifyJWT,
  rateLimiter("codeforces", syncCodeforcesStats)
);

router.post(
  "/sync/leetcode",
  verifyJWT,
  rateLimiter("leetcode", syncLeetcodeStats)
);

router.post(
  "/sync/codechef",
  verifyJWT,
  rateLimiter("codechef", syncCodechefStats)
);
router.get("/me", verifyJWT, getMyStats);

export default router;
