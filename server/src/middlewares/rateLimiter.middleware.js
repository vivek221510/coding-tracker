import axios from "axios";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const rateLimiter = (platform, sync) => {
  const cooldowns = new Map();
  const inProgress = new Set();

  return asyncHandler(async (req, res) => {
    if (res.destroyed) return;

    const userId = req.user._id.toString();
    const currentTime = Date.now();

    // Check duplicate requests
    if (inProgress.has(userId)) {
      throw new ApiError(429, "Synchronization already in progress");
    }

    // Check cooldown
    const expiryTime = cooldowns.get(userId);

    if (expiryTime && currentTime < expiryTime) {
      const remainingTime = Math.ceil((expiryTime - currentTime) / 1000);

      res.set("Retry-After", String(remainingTime));

      throw new ApiError(429, `Please wait ${remainingTime} seconds`);
    }

    // Create cancellation controller
    const controller = new AbortController();

    const http = axios.create({
      signal: controller.signal,
      timeout: 10000,
    });

    const onClose = () => {
      if (!res.writableFinished) {
        controller.abort();
      }
    };

    inProgress.add(userId);

    res.once("close", onClose);

    let cooldown = 15 * 1000;

    try {
      await sync(req, res, http);

      if (res.writableEnded && res.statusCode >= 200 && res.statusCode < 300) {
        cooldown = 5 * 60 * 1000;
      }
    } catch (error) {
      if (controller.signal.aborted || res.destroyed) {
        return;
      }

      throw error;
    } finally {
      res.off("close", onClose);

      inProgress.delete(userId);

      const until = Date.now() + cooldown;

      cooldowns.set(userId, until);

      setTimeout(() => {
        if (cooldowns.get(userId) === until) {
          cooldowns.delete(userId);
        }
      }, cooldown).unref();
    }
  });
};

export default rateLimiter;
