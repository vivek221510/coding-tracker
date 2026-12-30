import { Router } from "express";

import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  requestRegistrationCode,
  refreshAccessToken,
} from "../controllers/user.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes

router.post("/register/code", requestRegistrationCode);

router.post("/register", registerUser);

router.post("/login", loginUser);

router.post("/refresh-token", refreshAccessToken);

// Protected routes

router.get("/current-user", verifyJWT, getCurrentUser);

router.post("/logout", verifyJWT, logoutUser);

export default router;
