import axios from "axios";
import { setTimeout as sleep } from "node:timers/promises";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

export default function rateLimiter(platform, sync) {
  // Shared state
  const inProgress = new Set();
  const cooldowns = new Map();
  const queue = [];
  let isProcessing = false;

  // Queue configuration
  const gapMs = platform === "codeforces" ? 2100 : 500;
  const maxWaiting = 10;
  const maxWaitMs = 25_000;

  // Add a request to the queue
  function enqueue(task, signal) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();

      if (queue.length >= maxWaiting) {
        return reject(new ApiError(503, "Sync queue is full"));
      }

      const job = { task, resolve, reject };

      function remove(error) {
        const index = queue.indexOf(job);

        if (index === -1) return;

        queue.splice(index, 1);
        job.cleanup();
        reject(error);
      }

      const cancel = () => remove(signal.reason);

      const timer = setTimeout(() => {
        remove(new ApiError(503, "Sync queue wait timed out"));
      }, maxWaitMs);

      job.cleanup = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
      };

      signal.addEventListener("abort", cancel, {
        once: true,
      });

      queue.push(job);

      void processQueue();
    });
  }

  // Process requests in FIFO order
  async function processQueue() {
    if (isProcessing) return;

    isProcessing = true;

    try {
      while (queue.length > 0) {
        const job = queue.shift();

        job.cleanup();

        try {
          const result = await job.task();

          job.resolve(result);
        } catch (error) {
          job.reject(error);
        }

        await sleep(gapMs);
      }
    } finally {
      isProcessing = false;
    }
  }

  // Express middleware
  return asyncHandler(async (req, res) => {
    if (res.destroyed) return;

    const userId = String(req.user._id);

    // Prevent duplicate synchronization
    if (inProgress.has(userId)) {
      throw new ApiError(429, "Synchronization already in progress");
    }

    // Check cooldown
    const remainingMs = (cooldowns.get(userId) ?? 0) - Date.now();

    if (remainingMs > 0) {
      const seconds = Math.ceil(remainingMs / 1000);

      res.set("Retry-After", String(seconds));

      throw new ApiError(429, `Please wait ${seconds} seconds`);
    }

    // Cancellation controller
    const controller = new AbortController();

    const { signal } = controller;

    const client = axios.create({
      signal,
      timeout: 10_000,
    });

    // Automatically queue API requests
    const http = {
      get: (...args) => enqueue(() => client.get(...args), signal),

      post: (...args) => enqueue(() => client.post(...args), signal),
    };

    // Cancel requests when client disconnects
    const onClose = () => {
      if (!res.writableFinished) {
        controller.abort();
      }
    };

    res.once("close", onClose);

    inProgress.add(userId);

    let cooldownMs = 15_000;

    try {
      await sync(req, res, http);

      if (res.writableEnded && res.statusCode >= 200 && res.statusCode < 300) {
        cooldownMs = 5 * 60_000;
      }
    } catch (error) {
      if (signal.aborted || res.destroyed) return;

      if (error.statusCode === 503) {
        res.set("Retry-After", "15");
      }

      if (axios.isAxiosError(error)) {
        if (["ECONNABORTED", "ETIMEDOUT"].includes(error.code)) {
          throw new ApiError(504, "Platform request timed out");
        }

        throw new ApiError(502, "Platform request failed");
      }

      throw error;
    } finally {
      res.off("close", onClose);

      inProgress.delete(userId);

      const until = Date.now() + cooldownMs;

      cooldowns.set(userId, until);

      setTimeout(() => {
        if (cooldowns.get(userId) === until) {
          cooldowns.delete(userId);
        }
      }, cooldownMs).unref();
    }
  });
}
