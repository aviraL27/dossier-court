import test from "node:test";
import assert from "node:assert/strict";
import { extract, trialInput } from "../src/lib/court/intake";
import { quantify } from "../src/lib/court/quant";
import { assess, card } from "../src/lib/court/verdict";
import { exhibit, finding } from "../src/lib/court/evidence";
import { fixtures } from "../src/lib/fixtures";

test("extracts FX promises, issuer, regulator and urgency", () => {
  const c = extract(fixtures[0].input);
  assert.deepEqual(c.currencyPair, { base: "USD", quote: "INR" });
  assert.equal(c.entityName, "Meridian Example Capital");
  assert.deepEqual(c.regulatorsClaimed, ["RBI"]);
  assert.ok(c.guaranteedLanguage && c.urgencyLanguage);
  const q = quantify(c);
  assert.equal(q.promisedAnnualSimplePct, 1095);
  assert.equal(q.multipleVsBaseline, 1095 / 8);
  assert.ok(
    Math.abs(q.promisedAnnualCompoundPct! - (1.03 ** 365 - 1) * 100) < 0.001,
  );
});
test("handles common periods, zero, absent periods and overflow", () => {
  for (const [term, n] of [
    ["1% per week", 52],
    ["1% every month", 12],
    ["1% annually", 1],
    ["0% daily", 0],
    ["100% safe", null],
  ] as const)
    assert.equal(quantify(extract(term)).promisedAnnualSimplePct, n);
  assert.ok(quantify(extract("9999% daily")).compoundOverflow);
});
test("classifies URLs by hostname and preserves source after extraction", () => {
  assert.equal(extract("https://youtu.be/sample").inputKind, "youtube");
  assert.equal(
    extract("https://youtube.com.example.org/video").inputKind,
    "url",
  );
  assert.equal(
    extract("3% daily", new URL("https://example.com")).promisedReturnPct,
    3,
  );
  assert.equal(extract("NASDAQ: AAPL").tickerOrCoin, "AAPL");
  assert.equal(extract("BTC").tickerOrCoin, "bitcoin");
  assert.equal(trialInput.safeParse({ input: " " }).success, false);
});
test("outages score no adverse points and insufficient evidence stays inconclusive", () => {
  const c = extract("Entity: Example Bank; RBI");
  const outage = exhibit(
    "registrar",
    finding("Lookup failed", "Unavailable", "DEGRADED"),
    "gleif",
  );
  const r = assess(c, [outage]);
  assert.equal(r.riskScore, 0);
  assert.equal(r.verdict, "INCONCLUSIVE");
  assert.match(card(c, r, [outage]), /Unavailable checks: gleif/);
});
test("warns on disproportionate returns and cites applicable evidence", () => {
  const c = extract(fixtures[0].input);
  const items = [
    exhibit(
      "registrar",
      finding("Empty", "No LEI", "UNVERIFIED", "noLei"),
      "gleif",
    ),
    exhibit("investigator", finding("Search", "Result returned"), "exa"),
  ].map((e, i) => ({ ...e, id: "Exhibit " + i }));
  const r = assess(c, items);
  assert.equal(r.riskScore, 90);
  assert.equal(r.verdict, "HIGH RISK");
  assert.ok(r.prosecutorBrief.some((s) => s.includes("[Exhibit 0]")));
});
