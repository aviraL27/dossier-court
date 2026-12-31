import test from "node:test";
import assert from "node:assert/strict";
import {
  Breaker,
  Failure,
  resilient,
  type Attempt,
} from "../src/lib/produck/resilience";
import { Session } from "../src/lib/produck/client";
import { investigate } from "../src/lib/court/roles";
import { extract } from "../src/lib/court/intake";
test("retries transient failures and allows one half-open probe", async (t) => {
  const breaker = new Breaker(),
    trace: Attempt[] = [];
  await assert.rejects(
    resilient(
      "a",
      breaker,
      async () => {
        throw new Failure(503);
      },
      (e) => trace.push(e),
    ),
  );
  assert.deepEqual(
    trace.map((e) => e.status),
    [503, 503, "CIRCUIT_OPEN"],
  );
  assert.ok(trace[0].backoffMs > 0);
  const after = Date.now() + 31000;
  t.mock.method(Date, "now", () => after);
  assert.equal(breaker.enter("a"), "HALF_OPEN");
  assert.throws(() => breaker.enter("a"));
  breaker.success("a");
  assert.equal(breaker.enter("a"), "CLOSED");
});
test("auth failure avoids retries", async () => {
  const trace: Attempt[] = [];
  await assert.rejects(
    resilient(
      "a",
      new Breaker(),
      async () => {
        throw new Failure(401);
      },
      (e) => trace.push(e),
    ),
  );
  assert.deepEqual(
    trace.map((x) => x.status),
    [401],
  );
});
test("discovery, warm cache, isolated demo fault and fallback use real call envelope", async (t) => {
  const previous = process.env.PRODUCK_API_KEY;
  process.env.PRODUCK_API_KEY = "fixture-only";
  t.after(() => {
    if (previous === undefined) delete process.env.PRODUCK_API_KEY;
    else process.env.PRODUCK_API_KEY = previous;
  });
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      const data = JSON.parse(String(options.body));
      calls.push(url);
      if (url.endsWith("/search"))
        return Response.json({
          candidates: [
            {
              providerId: data.provider,
              path: "/search",
              method: "POST",
              routeId: data.provider + ":discovered",
            },
          ],
        });
      assert.ok(data.route_id.endsWith(":discovered"));
      assert.ok(data.body.query);
      return Response.json({
        status: 200,
        body: { results: [{ title: "Example", url: "https://example.com" }] },
      });
    },
  );
  const c = extract("A general claim"),
    normal = new Session();
  await investigate(normal, c);
  const injected = new Session({ mode: "429", failProviders: ["tavily"] });
  const exhibits = await investigate(injected, c);
  assert.ok(
    exhibits.some((e) => e.provider === "exa" && e.stance === "NEUTRAL"),
  );
  assert.ok(injected.trace.some((e) => e.status === "INJECTED_429"));
  assert.ok(
    injected.trace.some(
      (e) => e.phase === "fallback" && e.fallbackFrom === "tavily",
    ),
  );
  const count = calls.length;
  await investigate(new Session(), c);
  assert.equal(calls.length, count);
});
