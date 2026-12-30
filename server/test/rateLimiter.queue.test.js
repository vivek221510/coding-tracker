import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { setImmediate as nextTurn } from "node:timers/promises";
import axios from "axios";
import rateLimiter from "../src/middlewares/rateLimiter.middleware.js";

// Setup simulated API requests
function setup(t, reply = async id => id) {
  const calls = [];
  const previous = axios.defaults.adapter;

  t.after(() => {
    axios.defaults.adapter = previous;
  });

  axios.defaults.adapter = async config => {
    const id = config.url;

    calls.push({
      id,
      method: config.method,
      at: performance.now(),
    });

    const data = await reply(id);

    return {
      status: 200,
      headers: {},
      config,
      data,
    };
  };

  function makeRoute(platform) {
    const handler = rateLimiter(platform, async (req, res, http) => {
      const response = await http[req.method](req.user._id);

      res.writableEnded = res.writableFinished = true;

      res.finish({
        status: 200,
        data: response.data,
      });
    });

    return function start(id, method = "get") {
      const res = new EventEmitter();

      res.statusCode = 200;

      const headers = {};

      res.set = (key, value) => {
        headers[key] = value;
      };

      const done = new Promise(resolve => {
        res.finish = resolve;

        handler({ user: { _id: id }, method }, res, error => {
          resolve({
            status: error.statusCode,
            message: error.message,
            headers,
          });
        });
      });

      function disconnect() {
        res.destroyed = true;
        res.emit("close");
      }

      return { done, disconnect };
    };
  }

  return { calls, makeRoute };
}

// TEST 1: FIFO execution and request spacing

test(
  "Different users share one FIFO queue for both GET and POST",
  { timeout: 6000 },
  async t => {
    let release;

    const hold = new Promise(resolve => {
      release = resolve;
    });

    const { calls, makeRoute } = setup(t, async id => {
      if (id === "A") await hold;

      return id;
    });

    const sync = makeRoute("leetcode");

    const a = sync("A");
    const b = sync("B", "post");
    const c = sync("C");

    await nextTurn();

    try {
      assert.deepEqual(
        calls.map(x => x.id),
        ["A"]
      );
    } finally {
      release();
    }

    const results = await Promise.all([a.done, b.done, c.done]);

    assert.deepEqual(
      calls.map(x => x.id),
      ["A", "B", "C"]
    );

    assert.deepEqual(
      calls.map(x => x.method),
      ["get", "post", "get"]
    );

    assert.deepEqual(
      results.map(x => x.data),
      ["A", "B", "C"]
    );

    assert.ok(calls[1].at - calls[0].at >= 480);
    assert.ok(calls[2].at - calls[1].at >= 480);
  }
);

// TEST 2: Failure handling

test(
  "A failed API call rejects only its own job",
  { timeout: 5000 },
  async t => {
    const { calls, makeRoute } = setup(t, async id => {
      if (id === "A") {
        throw new axios.AxiosError("timeout", "ECONNABORTED");
      }

      return id;
    });

    const sync = makeRoute("leetcode");

    const a = sync("A");
    const b = sync("B");

    assert.equal((await a.done).status, 504);

    assert.deepEqual(await b.done, {
      status: 200,
      data: "B",
    });

    assert.deepEqual(
      calls.map(x => x.id),
      ["A", "B"]
    );
  }
);

// TEST 3: Remove disconnected users

test(
  "A disconnected user leaves the waiting queue",
  { timeout: 5000 },
  async t => {
    const { calls, makeRoute } = setup(t);

    const sync = makeRoute("leetcode");

    const a = sync("A");
    const b = sync("B");
    const c = sync("C");

    b.disconnect();

    assert.equal((await a.done).status, 200);
    assert.equal((await c.done).status, 200);

    assert.deepEqual(
      calls.map(x => x.id),
      ["A", "C"]
    );
  }
);

// TEST 4: Independent platform queues

test(
  "A busy provider does not block a different platform",
  { timeout: 5000 },
  async t => {
    let release;

    const hold = new Promise(resolve => {
      release = resolve;
    });

    const { makeRoute } = setup(t, async id => {
      if (id === "A") await hold;

      return id;
    });

    const leetcode = makeRoute("leetcode");
    const codeforces = makeRoute("codeforces");

    const a = leetcode("A");
    const b = codeforces("B");

    try {
      assert.equal((await b.done).status, 200);
    } finally {
      release();
    }

    assert.equal((await a.done).status, 200);
  }
);

// TEST 5: Queue capacity protection

test(
  "The queue refuses an eleventh waiting call with 503",
  { timeout: 5000 },
  async t => {
    const { calls, makeRoute } = setup(t);

    const sync = makeRoute("leetcode");

    const first = sync("first");

    const waiting = Array.from({ length: 10 }, (_, i) => sync("waiting-" + i));

    try {
      const result = await sync("extra").done;

      assert.equal(result.status, 503);
      assert.equal(result.headers["Retry-After"], "15");
      assert.equal(calls.length, 1);
    } finally {
      for (const user of waiting) {
        user.disconnect();
      }
    }

    assert.equal((await first.done).status, 200);
  }
);
