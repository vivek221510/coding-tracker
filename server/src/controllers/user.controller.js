import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { User } from "../models/User.model.js";
import jwt from "jsonwebtoken";

import {
  normalizeEmail,
  requestRegistrationOtp,
  verifyRegistrationOtp,
} from "../services/otp.service.js";

// Generate access and refresh tokens
const generateAccessAndRefreshTokens = async userId => {
  const user = await User.findById(userId);

  const accessToken = user.generateAccessToken();

  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;

  await user.save({
    validateBeforeSave: false,
  });

  return {
    accessToken,
    refreshToken,
  };
};

// Request registration OTP
const requestRegistrationCode = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);

  const existingUser = await User.exists({ email });

  if (!existingUser) {
    await requestRegistrationOtp(email);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {},
        "If this email is new, check your inbox. Already registered? Log in."
      )
    );
});

// Register user after OTP verification
const registerUser = asyncHandler(async (req, res) => {
  const { username, email, password, code } = req.body || {};

  if (typeof username !== "string" || !username.trim()) {
    throw new ApiError(400, "Username required");
  }

  if (typeof password !== "string" || !password.trim()) {
    throw new ApiError(400, "Password required");
  }

  // Verify OTP before creating account
  const verifiedEmail = await verifyRegistrationOtp(email, code);

  let user;

  try {
    user = await User.create({
      username: username.trim(),
      email: verifiedEmail,
      password,
      emailVerifiedAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        409,
        "Email or username already in use. Log in or change your details and request a new code."
      );
    }

    throw error;
  }

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  return res
    .status(201)
    .json(
      new ApiResponse(201, createdUser, "Email verified. Account created.")
    );
});

// Login user
const loginUser = asyncHandler(async (req, res) => {
  const { email, username, password } = req.body;

  if (!(email || username)) {
    throw new ApiError(400, "Username or email is required");
  }

  if (typeof password !== "string" || !password.trim()) {
    throw new ApiError(400, "Password is required");
  }

  const user = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (!user) {
    throw new ApiError(404, "User does not exist");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "User logged in successfully"
      )
    );
});

// Logout user
const logoutUser = asyncHandler(async (req, res) => {
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
  };

  await User.findByIdAndUpdate(req.user._id, {
    $unset: {
      refreshToken: 1,
    },
  });

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "Logged out successfully"));
});

// Get current user
const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

// Refresh access token
const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token is missing");
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(decodedToken._id);

  if (!user) {
    throw new ApiError(401, "Invalid refresh token");
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new ApiError(401, "Refresh token is no longer valid");
  }

  const accessToken = user.generateAccessToken();

  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .json(new ApiResponse(200, {}, "Access token refreshed successfully"));
});

export {
  requestRegistrationCode,
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
  refreshAccessToken,
};
