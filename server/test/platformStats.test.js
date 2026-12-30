import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import axios from "axios";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { User } from "../src/models/User.model.js";
import { PlatformProfile } from "../src/models/PlatformProfile.model.js";
import { PlatformStats } from "../src/models/PlatformStats.model.js";

// Hold an upstream request open until the test explicitly releases it.
function gate() {
  let open;
  const wait = new Promise(resolve => {
    open = resolve;
  });
  return { wait, open };
}

// Use the real routes, auth middleware, limiter and controllers.
// Only the database and outbound platform requests are simulated.
async function setup(t, beforeReply = async () => {}) {
  const oldSecret = process.env.ACCESS_TOKEN_SECRET;
  const oldAdapter = axios.defaults.adapter;
  process.env.ACCESS_TOKEN_SECRET = randomUUID();
  const calls = [];
  const writes = [];

  t.mock.method(User, "findById", id => ({
    select: async () => ({ _id: id }),
  }));
  t.mock.method(PlatformProfile, "findOne", async ({ user }) =>
    user === "unlinked"
      ? null
      : {
          leetcodeUsername: user,
          codeforcesHandle: user,
          codechefHandle: user,
        }
  );
  t.mock.method(PlatformStats, "findOneAndUpdate", async ({ user }, update) => {
    const stats = { user, ...(update.$set ?? update) };
    writes.push(stats);
    return stats;
  });
  t.mock.method(
    PlatformStats,
    "findOne",
    async ({ user }) => writes.find(row => row.user === user) ?? null
  );

  axios.defaults.adapter = async config => {
    calls.push(config);
    await beforeReply(config, calls.length);
    const reply = data => ({ status: 200, headers: {}, data, config });
    if (config.url === "https://leetcode.com/graphql") {
      const { query } = JSON.parse(config.data);
      if (query.includes("getUserProfile")) {
        const acSubmissionNum = [{ difficulty: "All", count: 12 }];
        return reply({
          data: { matchedUser: { submitStats: { acSubmissionNum } } },
        });
      }
      return reply({
        data: { userContestRanking: null, userContestRankingHistory: [] },
      });
    }
    const ok = result => reply({ status: "OK", result });
    if (config.url.includes("/api/user.info?")) return ok([{ rating: 1400 }]);
    if (config.url.includes("/api/user.status?")) {
      const solved = { verdict: "OK", problem: { contestId: 10, index: "A" } };
      return ok([solved, solved]);
    }
    if (config.url.includes("/api/user.rating?")) return ok([]);
    if (config.url.includes("/codechef/")) return reply({ problemsSolved: 8 });
    throw new Error("Unexpected provider call");
  };

  const server = app.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
    server.closeAllConnections();
    axios.defaults.adapter = oldAdapter;
    if (oldSecret === undefined) delete process.env.ACCESS_TOKEN_SECRET;
    else process.env.ACCESS_TOKEN_SECRET = oldSecret;
  });
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/api/v1/stats/";
  async function request(path, user, signal = AbortSignal.timeout(10000)) {
    const headers = {};
    if (user) {
      const token = jwt.sign({ _id: user }, process.env.ACCESS_TOKEN_SECRET);
      headers.Authorization = "Bearer " + token;
    }
    const response = await fetch(url + path, {
      method: path === "me" ? "GET" : "POST",
      headers,
      signal,
    });
    return {
      status: response.status,
      retry: Number(response.headers.get("Retry-After")),
      body: await response.json(),
    };
  }
  return { request, calls, writes };
}

test("All sync routes and the stats read route require authentication", async t => {
  const { request, calls, writes } = await setup(t);
  for (const path of [
    "sync/codeforces",
    "sync/leetcode",
    "sync/codechef",
    "me",
  ]) {
    assert.equal((await request(path)).status, 401);
  }
  assert.equal(calls.length, 0);
  assert.equal(writes.length, 0);
});

test(
  "Two overlapping syncs for one user cause only one write",
  { timeout: 15000 },
  async t => {
    const started = gate();
    const release = gate();
    const { request, calls, writes } = await setup(t, async (_, number) => {
      if (number === 1) {
        started.open();
        await release.wait;
      }
    });
    const first = request("sync/leetcode", "memberA");
    try {
      await Promise.race([
        started.wait,
        first.then(() => assert.fail("First sync ended early")),
      ]);
      const duplicate = await request("sync/leetcode", "memberA");
      assert.equal(duplicate.status, 429);
      assert.match(duplicate.body.message, /already in progress/i);
      assert.equal(calls.length, 1);
      assert.equal(writes.length, 0);
    } finally {
      release.open();
    }
    const result = await first;
    assert.equal(result.status, 200);
    assert.equal(result.body.data.leetcodeSolved, 12);
    assert.equal(calls.length, 2);
    assert.equal(writes.length, 1);
    assert.ok(calls[0].signal instanceof AbortSignal);
    assert.equal(calls[0].timeout, 10000);
    const retry = await request("sync/leetcode", "memberA");
    assert.equal(retry.status, 429);
    assert.ok(retry.retry > 15 && retry.retry <= 300);
    const read = await request("me", "memberA");
    assert.equal(read.status, 200);
    assert.equal(read.body.data.leetcodeSolved, 12);
    assert.equal(writes.length, 1);
  }
);

test("The cooldown is separate for each user and platform", async t => {
  const { request, writes, calls } = await setup(t);
  const first = await request("sync/leetcode", "memberB");
  assert.equal(first.status, 200);
  const other = await request("sync/leetcode", "memberC");
  assert.equal(other.status, 200);
  const cf = await request("sync/codeforces", "memberB");
  assert.equal(cf.status, 200);
  assert.equal(cf.body.data.codeforcesSolved, 1);
  const cc = await request("sync/codechef", "memberB");
  assert.equal(cc.status, 200);
  assert.equal(cc.body.data.codechefSolved, 8);
  assert.equal(writes.length, 4);
  assert.equal(calls.length, 8);
  assert.ok(
    calls.every(c => c.signal instanceof AbortSignal && c.timeout === 10000)
  );
});

test("An unlinked profile returns 400, followed by a short cooldown", async t => {
  const { request, calls, writes } = await setup(t);
  const missing = await request("sync/leetcode", "unlinked");
  assert.equal(missing.status, 400);
  assert.match(missing.body.message, /username not linked/i);
  const retry = await request("sync/leetcode", "unlinked");
  assert.equal(retry.status, 429);
  assert.ok(retry.retry > 0 && retry.retry <= 15);
  assert.equal(calls.length, 0);
  assert.equal(writes.length, 0);
});

test(
  "A disconnected client cancels an in-flight provider request",
  { timeout: 10000 },
  async t => {
    const started = gate();
    const stopped = gate();
    const release = gate();
    const client = new AbortController();
    const { request, writes, calls } = await setup(t, async config => {
      config.signal.addEventListener("abort", stopped.open, { once: true });
      started.open();
      await Promise.race([stopped.wait, release.wait]);
    });
    const result = request("sync/leetcode", "memberD", client.signal);
    try {
      await Promise.race([
        started.wait,
        result.then(() => assert.fail("Sync ended early")),
      ]);
      client.abort();
      await assert.rejects(result, { name: "AbortError" });
      await stopped.wait;
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(calls.length, 1);
      assert.equal(writes.length, 0);
    } finally {
      client.abort();
      release.open();
    }
  }
);
