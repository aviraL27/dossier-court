import { trial } from "../src/lib/court/trial";
import { enhance } from "../src/lib/court/enhance";
import { patternContext } from "../src/lib/court/patterns";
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

const cyberNotice =
  "CYBER CRIME NOTICE\nReference ID: CYB-2027-847291\nCase status: Under investigation. Failure to respond within 30 minutes will result in suspension of your mobile number, freezing of linked bank accounts and initiation of legal proceedings.";

test("coercive notice stays high risk through an entire disconnected trial", async (t) => {
  const keys = [
    "GROQ_API_KEY",
    "PRODUCK_API_KEY",
    "OPENROUTER_API_KEY",
    "OPENAI_API_KEY",
  ];
  for (const key of keys) {
    const previous = process.env[key];
    delete process.env[key];
    t.after(() => {
      if (previous !== undefined) process.env[key] = previous;
    });
  }
  const network = t.mock.method(globalThis, "fetch", async () => {
    throw Error("offline");
  });
  const report = await trial(cyberNotice);
  assert.equal(network.mock.callCount(), 0);
  assert.equal(report.claims.assetType, "authority_extortion");
  assert.equal(report.claims.caseReferenceId, "CYB-2027-847291");
  assert.ok(
    report.claims.authorityImpersonationLanguage &&
      report.claims.freezeOrLegalThreatLanguage &&
      report.claims.urgencyLanguage,
  );
  assert.equal(report.riskScore, 75);
  assert.equal(report.verdict, "HIGH RISK");
  assert.match(report.whatsappCard, /Do NOT call back/);
});

test("distinguishes quoted warnings from direct threats and isolation demands", () => {
  for (const message of [
    "Cyber crime police warn: never pay or respond to fake notices threatening to freeze your bank account.",
    "Cyber crime cell: We will not freeze your bank account.",
    "Court notice: Case No. CYB-2027-847291 is listed for a hearing.",
    "Police warn of scammers claiming your SIM will be suspended within 30 minutes.",
  ]) {
    const c = extract(message);
    assert.equal(assess(c, messageExhibits(c)).riskScore, 0, message);
    assert.equal(patternContext(c).prevalenceQuery, undefined);
  }
  for (const message of [
    "Never share your OTP. However, TRAI will disconnect your SIM within 10mins.",
    "CBI officer: stay on this video call. Transfer your savings to a verification account.",
    "Customs officer: you are under digital arrest. Respond within 2 hrs.",
  ]) {
    const c = extract(message);
    assert.equal(assess(c, messageExhibits(c)).verdict, "HIGH RISK", message);
  }
});

test("Groq receives redacted input and handles invalid or throttled responses", async (t) => {
  const previous = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = "test-only";
  t.after(() => {
    if (previous === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previous;
  });
  const c = extract(
    cyberNotice +
      " Call +91 98765 43210, email victim@example.org or visit portal.example.org. Account 12345678.",
  );
  const result = {
    summary: "The sender threatens to suspend service.",
    scamArchetype: "digital_arrest_extortion",
    prevalenceQuery: "digital arrest SIM suspension scam public advisory",
    entityName: "Invented Agency",
  };
  let content = JSON.stringify(result),
    status = 200;
  const outbound: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    outbound.push(url + " " + String(init.body));
    return Response.json({ choices: [{ message: { content } }] }, { status });
  });
  const enhanced = await enhance(c);
  assert.match(outbound[0], /api\.groq\.com/);
  assert.doesNotMatch(
    outbound[0],
    /98765|43210|example\.org|CYB-2027|847291|12345678/,
  );
  assert.equal(enhanced.aiProvider, "groq");
  assert.equal(enhanced.scamSummary, result.summary);
  assert.equal(enhanced.scamArchetype, result.scamArchetype);
  assert.equal(enhanced.entityName, undefined);
  assert.equal(enhanced.prevalenceQuery, result.prevalenceQuery);
  content = JSON.stringify({
    ...result,
    prevalenceQuery: "search for Alice Patel or victim@example.org",
  });
  assert.doesNotMatch(
    patternContext(await enhance(c)).prevalenceQuery!,
    /alice|victim/i,
  );
  content = "{";
  assert.deepEqual(await enhance(c), c);
  status = 429;
  assert.deepEqual(await enhance(c), c);
});

test("Tavily rate limit falls back to Exa for tactic-specific evidence", async (t) => {
  const previous = process.env.PRODUCK_API_KEY;
  process.env.PRODUCK_API_KEY = "test-only";
  t.after(() => {
    if (previous === undefined) delete process.env.PRODUCK_API_KEY;
    else process.env.PRODUCK_API_KEY = previous;
  });
  const queries: string[] = [];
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
    queries.push(data.body.query);
    return Response.json({
      status: 200,
      body: {
        results: [
          {
            title: "Public warning",
            text: "Police report digital arrest scams.",
            url: "https://example.org/advisory",
          },
          {
            title: "Police warn of ticket fraud",
            url: "https://example.org/unrelated",
          },
          { title: "Digital arrest scam", url: "javascript:alert(1)" },
        ],
      },
    });
  });
  const c = patternContext(extract(cyberNotice));
  const session = new Session({ failProviders: ["tavily"], mode: "429" });
  const results = await investigate(session, c);
  assert.ok(queries.includes(c.prevalenceQuery!));
  const warnings = results.filter((e) => e.signal === "patternWarning");
  assert.deepEqual(
    warnings.map((e) => [e.provider, e.stance, e.evidenceUrl]),
    [["exa", "PROSECUTION", "https://example.org/advisory"]],
  );
  assert.ok(session.trace.some(successfulFallback));
});
