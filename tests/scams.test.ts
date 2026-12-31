import assert from "node:assert/strict";
import test from "node:test";
import { extract } from "../src/lib/court/intake";
import { Session } from "../src/lib/produck/client";
import { intake, investigate, messageExhibits } from "../src/lib/court/roles";
import { assess, card } from "../src/lib/court/verdict";
import { exhibit, finding } from "../src/lib/court/evidence";

import { successfulFallback } from "../src/components/dossier/utils";

const sbi =
  "**SBI ALERT:** Your bank account has been temporarily restricted due to incomplete KYC verification. Update your details within 30 minutes to avoid permanent suspension.\n\nVerify now: https://sbi-kyc-verify.example.com\n\nFailure to act may result in account restrictions.";
const notice =
  "SBI customer notice: Read our KYC guidance at https://onlinesbi.sbi. Never share your OTP.";

test("exact SBI message is high risk even offline and never scrapes the embedded destination", async () => {
  const session = new Session();
  const { claims: c, exhibits } = await intake(session, sbi);
  assert.equal(session.trace.length, 0);
  assert.equal(c.entityName, "State Bank of India");
  assert.equal(c.domain, undefined);
  assert.equal(c.assetType, "kyc_phishing");
  assert.ok(
    c.kycRequestLanguage && c.accountThreatLanguage && c.urgencyLanguage,
  );
  assert.equal(c.spoofedDomainCheck?.mismatch, true);
  const verdict = assess(c, [
    ...exhibits,
    exhibit("registrar", finding("Active", "Active LEI", "DEFENSE", "active")),
    exhibit(
      "investigator",
      finding("Wiki", "Public reference", "NEUTRAL", "established"),
    ),
  ]);
  assert.equal(verdict.verdict, "HIGH RISK");
  assert.equal(verdict.riskScore, 75);
  const shared = card(c, verdict, exhibits);
  assert.match(shared, /Do NOT click/);
  assert.doesNotMatch(shared, /https:\/\/sbi-kyc/);
});

test("brand and topic matching uses titles and snippets and excludes unrelated results", async (t) => {
  const previous = process.env.PRODUCK_API_KEY;
  process.env.PRODUCK_API_KEY = "test-only";
  t.after(() => {
    if (previous === undefined) delete process.env.PRODUCK_API_KEY;
    else process.env.PRODUCK_API_KEY = previous;
  });
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const data = JSON.parse(String(init.body));
    if (url.endsWith("/search"))
      return Response.json({
        candidates: [
          {
            routeId: data.provider,
            providerId: data.provider,
            path: "/search",
            method: "POST",
          },
        ],
      });
    assert.match(data.body.query, /State Bank of India/);
    assert.doesNotMatch(data.body.query, /example\.com/);
    return Response.json({
      status: 200,
      body: {
        results: [
          {
            title: "State Bank Of India (SBI) Warns Customers Of KYC Fraud",
            url: "https://example.org/story",
          },
          {
            title: "Customer update",
            content: "SBI warned about KYC phishing.",
            url: "https://example.org/update",
          },
          {
            title: "Another bank warns of fraud",
            url: "https://example.org/other",
          },
        ],
      },
    });
  });
  const c = extract(sbi),
    results = await investigate(new Session(), c);
  const warnings = results.filter((e) => e.signal === "warning");
  assert.equal(warnings.length, 2);
  assert.ok(
    warnings.every(
      (e) => e.provider === "tavily" && e.stance === "PROSECUTION",
    ),
  );
  const exhibits = [...messageExhibits(c), ...results].map((e, i) => ({
    ...e,
    id: "Exhibit " + i,
  }));
  assert.equal(assess(c, exhibits).riskScore, 95);
  const official = extract(notice);
  assert.ok(
    !(await investigate(new Session(), official)).some(
      (e) => e.signal === "warning",
    ),
  );
});

test("official domains, including subdomains, and defensive notices avoid a spoof finding", () => {
  for (const text of [
    notice,
    notice.replace("onlinesbi.sbi", "retail.sbi.bank.in"),
  ]) {
    const c = extract(text);
    assert.equal(c.spoofedDomainCheck?.mismatch, false);
    assert.equal(c.requestedAction, undefined);
    assert.equal(assess(c, messageExhibits(c)).riskScore, 0);
  }
  const mixed = extract(
    "SBI: Visit https://onlinesbi.sbi or verify now at https://onlinesbi.sbi.example.org.",
  );
  assert.equal(mixed.spoofedDomainCheck?.urlHost, "onlinesbi.sbi.example.org");
  assert.ok(mixed.spoofedDomainCheck?.mismatch);
});

test("payment and credential demands work across sectors; ordinary notices stay unflagged", () => {
  for (const [text, signal] of [
    ["To claim your scholarship, pay the release fee.", "advanceFee"],
    ["To book your job interview, send a registration deposit.", "advanceFee"],
    [
      "DHL: Pay a redelivery fee for your parcel. Visit https://delivery.example.org",
      "advanceFee",
    ],
    ["Microsoft support: install AnyDesk immediately.", "remoteAccess"],
    [
      "Send your verification code to collect your prize.",
      "credentialDisclosure",
    ],
    ["To resolve the tax bill, pay with gift cards.", "giftCardPayment"],
  ]) {
    const c = extract(text);
    const v = assess(c, messageExhibits(c));
    assert.equal(c.requestedAction, signal);
    assert.ok(v.riskScore >= 45);
  }
  for (const text of [
    "Your parcel was delivered.",
    "Never send your verification code.",
    "Job interview tomorrow. No fee is required.",
    "Follow the link for the meeting agenda.",
  ]) {
    const c = extract(text);
    assert.equal(c.requestedAction, undefined);
    assert.notEqual(c.assetType, "crypto");
    assert.equal(assess(c, messageExhibits(c)).riskScore, 0);
  }
});

test("ordinary vocabulary and a real brand do not authenticate private requests", () => {
  for (const text of [
    "The maker offers guaranteed delivery.",
    "Follow the link to reset your access token.",
  ]) {
    const c = extract(text);
    assert.equal(c.assetType, "unknown");
    assert.equal(assess(c, messageExhibits(c)).riskScore, 0);
  }
  assert.equal(
    extract("Pay a recruitment fee to avoid losing the job.").requestedAction,
    "advanceFee",
  );
  const c = extract(
    "SBI customer services: contact this number about your statement.",
  );
  const references = [
    exhibit(
      "registrar",
      finding("Active LEI", "Identity", "DEFENSE", "active"),
    ),
    exhibit(
      "investigator",
      finding("Public reference", "Identity", "NEUTRAL", "established"),
    ),
    exhibit("investigator", finding("Search", "Public information"), "tavily"),
  ];
  assert.equal(assess(c, references).verdict, "INCONCLUSIVE");
});

test("fallback badge accepts successful execution only", () => {
  for (const status of [401, 429, 502, "CIRCUIT_OPEN"])
    assert.equal(
      successfulFallback({ usedFallback: true, phase: "execute", status }),
      false,
    );
  for (const status of [200, 204, "OK"])
    assert.equal(
      successfulFallback({ usedFallback: true, phase: "execute", status }),
      true,
    );
  assert.equal(
    successfulFallback({ usedFallback: true, phase: "search", status: 200 }),
    false,
  );
});
