import { z } from "zod";

// Known first-party hostnames. A match identifies a destination, never the sender.
const registry = [
  [
    "State Bank of India",
    "SBI|YONO",
    "sbi.bank.in|sbi.co.in|onlinesbi.sbi|bank.sbi|onlinesbi.com|onlinesbi.sbi.bank.in",
  ],
  ["HDFC Bank", "HDFC", "hdfc.bank.in|hdfcbank.com"],
  ["ICICI Bank", "ICICI", "icici.bank.in|icicibank.com"],
  ["Axis Bank", "Axis", "axis.bank.in|axisbank.com"],
  ["Kotak Mahindra Bank", "Kotak", "kotak.bank.in|kotak.com"],
  ["Punjab National Bank", "PNB", "pnb.bank.in|pnbindia.in"],
  ["Bank of Baroda", "BOB", "bankofbaroda.bank.in|bankofbaroda.in"],
  ["Reserve Bank of India", "RBI", "rbi.org.in"],
  ["National Payments Corporation of India", "NPCI", "npci.org.in"],
  ["UIDAI", "Unique Identification Authority of India", "uidai.gov.in"],
  ["Paytm", "", "paytm.com"],
  ["PhonePe", "", "phonepe.com"],
  ["Google Pay", "GPay", "pay.google.com|support.google.com"],
  ["EPFO", "Employees Provident Fund Organisation", "epfindia.gov.in"],
  ["IRCTC", "", "irctc.co.in|irctc.com"],
  ["Amazon", "", "amazon.in|amazon.com|amazon.co.uk|amazon.de"],
  ["Flipkart", "Flipcart", "flipkart.com"],
  ["Microsoft", "", "microsoft.com|live.com|microsoftonline.com"],
  ["FedEx", "", "fedex.com"],
  ["DHL", "", "dhl.com"],
].map(([name, aliases, domains]) => ({
  name,
  aliases: [name, ...aliases.split("|").filter(Boolean)],
  domains: domains.split("|"),
}));

export function brandAliases(name?: string) {
  return registry.find((b) => b.name === name)?.aliases ?? [];
}
export function mentions(text: string, term: string) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const needle = term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return !!needle && (" " + words + " ").includes(" " + needle + " ");
}

const links =
  /\b(?:https?:\/\/[^\s<>"\x60]+|(?:www\.)?(?:[a-z\d-]+\.)+(?:com|org|net|in|io|sbi|gov|co|ly)(?:\/[^\s<>"\x60]*)?)(?![\w.-])/gi;
export const domainCheck = z.object({
  urlHost: z.string(),
  officialDomains: z.array(z.string()),
  mismatch: z.boolean(),
  suspiciousTokens: z.array(z.string()),
});
export const actionSchema = z.enum([
  "credentialDisclosure",
  "advanceFee",
  "remoteAccess",
  "giftCardPayment",
]);
// Evaluate instructions locally. A warning in one clause must not cancel a demand in another.
function actionableProse(prose: string) {
  return prose
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\b((?:case|ref|fir|ticket|docket)\s+no)\./gi, "$1")
    .split(/[.!?;\n]+|\b(?:but|however)\b/i)
    .map((clause) =>
      clause
        .replace(
          /\b(?:beware of|watch out for|warning about|ignore (?:fake|fraudulent)|(?:you should|please) report (?:the |this |such )?(?:scam|incident)|(?:police|officials?|authorities|bank)\s+warn(?:s|ed)?\b|scammers? (?:may|often|claim|threaten)|fraudsters? (?:may|often|claim|threaten))[^;]*/gi,
          "",
        )
        .replace(
          /\b(?:never|avoid|do not|don't|won't|will not)\s+(?:be\s+)?(?:ask|threaten|freeze|suspend|block|arrest|pay|respond|share|send|transfer|install|download|call|click|grant|visit|open|tell|reply)\w*\b[^,]*/gi,
          "",
        ),
    )
    .join("\n");
}

const authorityCue =
  /\b(?:cyber\s*crime|digital arrest|official investigation|law enforcement|crime branch|narcotics (?:bureau|control)|customs (?:department|officer)|enforcement directorate|cbi|ncb|trai|telecom department|income tax notice|police (?:department|station|officer|notice|warrant)|court (?:notice|summons|order)|case registered|under investigation)\b/i;
const restriction =
  /\b(?:(?:mobile|sim|phone|bank accounts?)(?: (?:card|number|accounts?))? (?:will be|shall be|is being|faces?) (?:suspend|block|disconnect|deactivat|freez|froz|seiz)\w*|(?:suspension|freezing|disconnection|seizure) of (?:your |linked |the )*(?:mobile|sim|phone|bank accounts?)|(?:freeze|suspend|disconnect|seize) your (?:bank accounts?|mobile|sim|phone))\b/i;
const coercedTransfer =
  /\b(?:transfer|move|send)\s+(?:all\s+)?(?:your\s+)?(?:money|funds|savings|balance)\s+(?:in)?to\s+(?:our |a |the )?(?:safe|verification|security) account\b/i;
const legalThreat =
  /\b(?:face (?:arrest|legal action)|(?:initiat\w*|avoid|face|start)\s+(?:of\s+)?legal proceedings?|arrest warrant|non[- ]bailable warrant|you (?:are|have been placed) under digital arrest|you (?:will|shall) be arrested)\b/i;
export function inspectMessage(text: string, source?: URL) {
  const hosts = new Set<string>();
  if (source) hosts.add(source.hostname);
  const prose = text.replace(links, (raw) => {
    raw = raw.replace(/[.,;:!?)\]]+$/, "");
    try {
      if (!source)
        hosts.add(
          new URL(/^https?:/i.test(raw) ? raw : "https://" + raw).hostname
            .toLowerCase()
            .replace(/\.$/, ""),
        );
    } catch {}
    return " ";
  });
  const named = registry.filter((b) =>
    b.aliases.some((a) => mentions(prose, a)),
  );
  const brand = named.length === 1 ? named[0] : undefined;
  const active = actionableProse(prose);
  const authorityImpersonationLanguage = authorityCue.test(active);
  const freezeOrLegalThreatLanguage =
    restriction.test(active) ||
    legalThreat.test(active) ||
    (authorityImpersonationLanguage && coercedTransfer.test(active));
  const caseReferenceId = active.match(
    /\b(?:reference|ref|case|fir|docket|ticket)\s*(?:id|no\.?|number|#)?\s*[:#-]?\s*([a-z]{2,8}[-/]\d{2,6}[-/]\d{3,10}|\d{6,14})\b/i,
  )?.[1];
  const accountThreatLanguage =
    /\b(temporarily (?:restricted|blocked|suspended|locked)|permanent(?:ly)? (?:suspension|closure|block|deactivation)|account (?:will be |has been |is )?(?:suspended|blocked|locked|frozen|deactivated|restrictions?)|failure to act|incomplete kyc)\b/i.test(
      active,
    );
  const kycRequestLanguage =
    /\b(kyc|pan card|aadhaar|otp|cvv|pin|password|verify your (?:account|identity|bank|card|upi))\b/i.test(
      active,
    );
  const urgencyLanguage =
    (authorityImpersonationLanguage &&
      freezeOrLegalThreatLanguage &&
      /\b(?:stay|remain) on (?:the |this )?(?:video )?call\b/i.test(active)) ||
    /\b(limited slots|dm (?:now|fast)|act (?:now|fast)|last \d+ hours?|today only|within\s+\d+[ -]*(?:mins?|minutes?|hrs?|hours?|days?)|verify now|last chance|urgent|immediately|immediate action|update (?:your )?(?:details|kyc|account) now)\b/i.test(
      active,
    );
  const action =
    /\b(?:send|share|reply with|tell (?:me|us))\s+(?:(?:us|me|your|the|a)\s+){0,3}(?:otp|password|pin|cvv|verification code|one.time code)\b/i.test(
      active,
    )
      ? "credentialDisclosure"
      : /\b(?:install|download|grant)\b[^\n]{0,50}\b(?:anydesk|teamviewer|remote (?:access|desktop))\b/i.test(
            active,
          )
        ? "remoteAccess"
        : /\b(?:pay|send)\b[^\n]{0,55}\bgift cards?\b/i.test(active)
          ? "giftCardPayment"
          : /\b(?:pay|send|transfer)\b[^\n]{0,65}\b(?:fee|deposit)\b/i.test(
                active,
              ) &&
              /\b(job|interview|recruitment|prize|lottery|winnings|parcel|redelivery|grant|scholarship)\b/i.test(
                active,
              )
            ? "advanceFee"
            : undefined;
  const directed =
    /\b(verify|update|login|log in|sign in|click|visit|pay|claim|open|unlock|activate|confirm)\b/i.test(
      active,
    );
  const checks = Array.from(hosts, (urlHost) => {
    const known = brand?.domains.some(
      (domain) => urlHost === domain || urlHost.endsWith("." + domain),
    );
    const tokens: string[] =
      urlHost.match(
        /kyc|verify|update|alert|login|secure|unlock|reward|claim|example\.com/gi,
      ) ?? [];
    if (/^(?:\d+\.){3}\d+$/.test(urlHost)) tokens.push("IP address");
    if (["bit.ly", "tinyurl.com", "t.co"].includes(urlHost))
      tokens.push("shortened URL");
    return {
      urlHost,
      officialDomains: brand?.domains ?? [],
      mismatch: !!brand && !known && (directed || accountThreatLanguage),
      suspiciousTokens: tokens,
    };
  });
  return {
    authorityImpersonationLanguage,
    freezeOrLegalThreatLanguage,
    caseReferenceId,
    claimedBrand: brand?.name,
    accountThreatLanguage,
    kycRequestLanguage,
    urgencyLanguage,
    requestedAction: actionSchema.optional().parse(action),
    spoofedDomainCheck: checks.find((x) => x.mismatch) ?? checks[0],
  };
}
