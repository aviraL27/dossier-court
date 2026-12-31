import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/trial/route";
import { fixtures } from "../src/lib/fixtures";
import { extract } from "../src/lib/court/intake";

test("malformed JSON and invalid fault controls return client errors", async () => {
  for (const body of [
    "{",
    JSON.stringify({
      input: "pitch",
      faultInjection: { mode: "unexpected", failProviders: [] },
    }),
  ]) {
    const response = await POST(
      new Request("http://localhost/api/trial", { method: "POST", body }),
    );
    assert.equal(response.status, 400);
  }
});

test("overlong numeric tokens do not break extraction", () => {
  assert.equal(
    extract("9".repeat(400) + "% daily").promisedReturnPct,
    undefined,
  );
});

test("a trial with all providers unavailable still delivers a cited report", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({}, { status: 401 }),
  );
  const response = await POST(
    new Request("http://localhost/api/trial", {
      method: "POST",
      body: JSON.stringify({ input: fixtures[0].input }),
    }),
  );
  assert.equal(response.status, 200);
  const report = await response.json();
  assert.equal(report.riskScore, 65);
  assert.deepEqual(
    new Set(report.stats.degradedRoles),
    new Set(["registrar", "quant", "investigator"]),
  );
  assert.ok(report.whatsappCard.includes("Unavailable checks"));
  assert.ok(
    report.factors.every((f: { exhibitId: string }) =>
      report.exhibits.some((e: { id: string }) => e.id === f.exhibitId),
    ),
  );
});
