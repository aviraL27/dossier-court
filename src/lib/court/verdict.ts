import type { Claims } from "./intake";
import type { Exhibit } from "./evidence";
import { quantify } from "./quant";
export function assess(c: Claims, exhibits: Exhibit[], q = quantify(c)) {
  const factors: { reason: string; points: number; exhibitId?: string }[] = [];
  const signal = (s: string) => exhibits.find((e) => e.signal === s);
  const add = (reason: string, points: number, e?: Exhibit) =>
    factors.push({ reason, points, exhibitId: e?.id });
  const intake = exhibits.find((e) => e.role === "bailiff");
  const unrealistic =
    (q.multipleVsBaseline ?? 0) > 5 || (q.promisedAnnualSimplePct ?? 0) > 50;
  const spoof = signal("domainSpoof"),
    threat = signal("kycThreat");
  const coercion = signal("coerciveAuthorityThreat");
  const freeze = signal("freezeOrLegalThreat");
  if (coercion) {
    add("Authority notice paired with a threat of sanctions", 55, coercion);
    if (c.caseReferenceId)
      add("The threat cites a case reference", 5, coercion);
  } else if (freeze && !threat)
    add("Threatened service restrictions or legal action", 25, freeze);
  const advisory = signal("patternWarning");
  if (
    advisory &&
    !exhibits.some(
      (e) => e.signal === "warning" && e.evidenceUrl === advisory.evidenceUrl,
    )
  )
    add("Published warning describes the same tactic", 15, advisory);
  if (spoof)
    add(
      "Message directs the recipient outside known domains for the claimed brand",
      35,
      spoof,
    );
  if (threat)
    add("Verification request paired with an account threat", 25, threat);
  if (
    c.requestedAction &&
    !(threat && c.requestedAction === "credentialDisclosure")
  ) {
    const item = signal(c.requestedAction);
    if (item) add(item.headline, 45, item);
  }
  if (unrealistic)
    add("Promised return exceeds the annual threshold", 30, signal("annual"));
  const financial =
    c.promisedReturnPct !== undefined ||
    ["fx", "crypto", "equity", "deposit"].includes(c.assetType);
  if (financial && c.guaranteedLanguage)
    add("Guarantee or no-loss language", 20, intake);
  if (c.urgencyLanguage) add("High-pressure language", 15, intake);
  if (
    signal("noLei") &&
    c.regulatorsClaimed.length &&
    ["fx", "equity", "deposit", "crypto"].includes(c.assetType)
  )
    add("Claimed regulated firm has no matching LEI", 15, signal("noLei"));
  const searched = exhibits.find(
    (e) => ["tavily", "exa"].includes(e.provider) && e.stance !== "DEGRADED",
  );
  if (searched && c.regulatorsClaimed.some((r) => !signal("official:" + r)))
    add(
      "Regulator claim lacks matching official evidence in these results",
      10,
      searched,
    );
  if (signal("warning"))
    add("Search warning names the subject", 20, signal("warning"));
  const established = !!(signal("active") && signal("established"));
  const check = c.spoofedDomainCheck;
  const firstParty = check?.officialDomains.some(
    (d) => check.urlHost === d || check.urlHost.endsWith("." + d),
  );
  const identityRelevant = established && (!c.claimedBrand || firstParty);
  if (
    identityRelevant &&
    !coercion &&
    !freeze &&
    !spoof &&
    !threat &&
    !c.requestedAction
  )
    add(
      "Active legal identity and matching public reference",
      -20,
      signal("active"),
    );
  if (
    financial &&
    !coercion &&
    !freeze &&
    !unrealistic &&
    !c.kycRequestLanguage &&
    !c.accountThreatLanguage &&
    !spoof &&
    !c.requestedAction &&
    (q.promisedAnnualSimplePct ?? 0) <= 20 &&
    !c.urgencyLanguage &&
    !c.guaranteedLanguage
  )
    add("No high return, urgency or guarantee identified", -10, intake);
  const riskScore = Math.min(
    100,
    Math.max(
      0,
      factors.reduce((sum, x) => sum + x.points, 0),
    ),
  );
  const verdict =
    riskScore >= 70
      ? "HIGH RISK"
      : riskScore >= 45
        ? "SUSPICIOUS"
        : riskScore >= 25 ||
            !identityRelevant ||
            !searched ||
            factors.some((f) => f.points > 0)
          ? "INCONCLUSIVE"
          : "LIKELY LEGITIMATE";
  const brief = (sign: number) =>
    factors
      .filter((f) => f.points * sign > 0)
      .map((f) => f.reason + (f.exhibitId ? " [" + f.exhibitId + "]" : ""));
  const prosecutorBrief = brief(1),
    defenseBrief = brief(-1);
  if (!prosecutorBrief.length)
    prosecutorBrief.push("No scored adverse evidence found.");
  if (!defenseBrief.length)
    defenseBrief.push("No scored mitigating evidence found.");
  if (riskScore < 25 && verdict === "INCONCLUSIVE")
    defenseBrief.push(
      "Available evidence is insufficient to clear this pitch.",
    );
  return { riskScore, verdict, factors, prosecutorBrief, defenseBrief };
}
export function card(
  c: Claims,
  decision: ReturnType<typeof assess>,
  exhibits: Exhibit[],
) {
  const evidence = [
    ...exhibits.filter(
      (e) =>
        e.signal === "annual" ||
        e.stance === "PROSECUTION" ||
        e.stance === "DEFENSE",
    ),
    ...exhibits.filter((e) => e.role !== "bailiff" && e.stance === "NEUTRAL"),
  ];
  const unavailable = [
    ...new Set(
      exhibits.filter((e) => e.stance === "DEGRADED").map((e) => e.provider),
    ),
  ];
  const sharedClaim = c.freezeOrLegalThreatLanguage
    ? "The sender threatens service restrictions or legal action."
    : c.spoofedDomainCheck?.mismatch ||
        c.requestedAction ||
        c.accountThreatLanguage
      ? "The message asks you to act" +
        (c.claimedBrand ? " in the name of " + c.claimedBrand : "") +
        "."
      : c.rawText.replace(/\s+/g, " ").slice(0, 180);
  return [
    "Family reality check",
    decision.verdict + " · " + decision.riskScore + "/100",
    "Claim: " + sharedClaim,
    ...evidence
      .slice(0, 3)
      .map(
        (e) =>
          "• " +
          e.summary.slice(0, 180) +
          " (" +
          e.provider +
          ", " +
          e.id +
          ")",
      ),
    c.freezeOrLegalThreatLanguage
      ? "Do NOT call back, pay, or share details. Verify independently with the agency or your bank using its published number. In India, report suspected cybercrime at cybercrime.gov.in."
      : c.accountThreatLanguage ||
          c.kycRequestLanguage ||
          c.spoofedDomainCheck?.mismatch
        ? "Do NOT click the link or share OTP/KYC. Open the official app or website directly."
        : c.requestedAction === "remoteAccess"
          ? "Contact support independently before granting anyone access to your device."
          : "Verify the request directly with the organization before sending money or personal information.",
    unavailable.length ? "Unavailable checks: " + unavailable.join(", ") : "",
  ]
    .filter(Boolean)
    .join("\n");
}
