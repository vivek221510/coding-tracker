import {
  createHmac,
  hkdfSync,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { EmailChallenge } from "../models/EmailChallenge.model.js";
import sendRegistrationOtp from "./email.service.js";
import ApiError from "../utils/ApiError.js";

const minute = 60_000;

// Validate and normalize email
export function normalizeEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";

  if (
    email.length > 254 ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)
  ) {
    throw new ApiError(400, "Enter a valid email address");
  }

  return email;
}

// Generate secure hash
function digest(...parts) {
  const secret = process.env.ACCESS_TOKEN_SECRET;

  if (!secret) {
    throw new ApiError(503, "Verification is unavailable");
  }

  const key = hkdfSync("sha256", secret, "", "codearena/signup/v1", 32);

  return createHmac("sha256", key).update(JSON.stringify(parts)).digest("hex");
}

// Generate and send OTP
export async function requestRegistrationOtp(value) {
  const email = normalizeEmail(value);

  const id = digest("email", email);

  const otp = String(randomInt(1_000_000)).padStart(6, "0");

  const nonce = randomUUID();

  const now = Date.now();

  let previous;

  // Prevent simultaneous OTP requests
  try {
    previous = await EmailChallenge.findOneAndUpdate(
      {
        _id: id,
        resendAt: { $lte: new Date(now) },
      },
      {
        $set: {
          nonce,
          remaining: 0,
          resendAt: new Date(now + minute),
          expiresAt: new Date(now + 10 * minute),
        },

        $unset: {
          digest: 1,
        },
      },
      {
        upsert: true,
        returnDocument: "before",
      }
    ).lean();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(429, "Wait 60 seconds before requesting another OTP");
    }

    throw error;
  }

  // Send OTP through Brevo
  try {
    await sendRegistrationOtp(email, otp);
  } catch (error) {
    // Restore previous OTP if email delivery fails
    if (previous) {
      await EmailChallenge.replaceOne({ _id: id, nonce }, previous);
    } else {
      await EmailChallenge.deleteOne({
        _id: id,
        nonce,
      });
    }

    throw error;
  }

  // Store hashed OTP
  const result = await EmailChallenge.updateOne(
    {
      _id: id,
      nonce,
    },
    {
      $set: {
        digest: digest("otp", id, nonce, otp),

        remaining: 5,

        expiresAt: new Date(Date.now() + 10 * minute),
      },
    }
  );

  if (!result.matchedCount) {
    throw new ApiError(503, "Please request a new OTP");
  }
}

// Verify OTP
export async function verifyRegistrationOtp(value, otp) {
  const email = normalizeEmail(value);

  const id = digest("email", email);

  const invalid = new ApiError(400, "Invalid or expired OTP");

  // Validate OTP format
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
    throw invalid;
  }

  // Check expiration and remaining attempts
  const entry = await EmailChallenge.findOneAndUpdate(
    {
      _id: id,

      remaining: { $gt: 0 },

      expiresAt: { $gt: new Date() },
    },
    {
      $inc: {
        remaining: -1,
      },
    },
    {
      returnDocument: "after",
    }
  ).lean();

  if (!entry?.digest) {
    throw invalid;
  }

  // Compare hashed OTP
  const expected = digest("otp", id, entry.nonce, otp);

  if (!timingSafeEqual(Buffer.from(entry.digest), Buffer.from(expected))) {
    throw invalid;
  }

  // Delete OTP after successful verification
  const result = await EmailChallenge.deleteOne({
    _id: id,

    nonce: entry.nonce,

    expiresAt: { $gt: new Date() },
  });

  if (result.deletedCount !== 1) {
    throw invalid;
  }

  return email;
}
