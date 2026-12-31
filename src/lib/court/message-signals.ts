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
  const accountThreatLanguage =
    /\b(temporarily (?:restricted|blocked|suspended|locked)|permanent(?:ly)? (?:suspension|closure|block|deactivation)|account (?:will be |has been |is )?(?:suspended|blocked|locked|frozen|deactivated|restrictions?)|failure to act|incomplete kyc)\b/i.test(
      prose,
    );
  const kycRequestLanguage =
    /\b(kyc|pan card|aadhaar|otp|cvv|pin|password|verify your (?:account|identity|bank|card|upi))\b/i.test(
      prose,
    );
  const urgencyLanguage =
    /\b(limited slots|dm (?:now|fast)|act (?:now|fast)|last \d+ hours?|today only|within \d+ (?:mins?|minutes?|hrs?|hours?|days?)|verify now|last chance|urgent|immediately|immediate action|update (?:your )?(?:details|kyc|account) now)\b/i.test(
      prose,
    );
  // Evaluate requests clause by clause so protective instructions do not become demands.
  const requests = prose
    .split(/[.!?;\n]+/)
    .map((s) =>
      s.replace(
        /\b(?:never|avoid|do not|don't|won't|will not)\s+(?:asking\s+(?:you\s+)?to\s+|ask\s+(?:you\s+)?to\s+)?(?:send|share|reply|tell|pay|transfer|install|download|grant|click|visit|open)\w*\b[^,]*/gi,
        "",
      ),
    )
    .join("\n");
  const action =
    /\b(?:send|share|reply with|tell (?:me|us))\s+(?:(?:us|me|your|the|a)\s+){0,3}(?:otp|password|pin|cvv|verification code|one.time code)\b/i.test(
      requests,
    )
      ? "credentialDisclosure"
      : /\b(?:install|download|grant)\b[^\n]{0,50}\b(?:anydesk|teamviewer|remote (?:access|desktop))\b/i.test(
            requests,
          )
        ? "remoteAccess"
        : /\b(?:pay|send)\b[^\n]{0,55}\bgift cards?\b/i.test(requests)
          ? "giftCardPayment"
          : /\b(?:pay|send|transfer)\b[^\n]{0,65}\b(?:fee|deposit)\b/i.test(
                requests,
              ) &&
              /\b(job|interview|recruitment|prize|lottery|winnings|parcel|redelivery|grant|scholarship)\b/i.test(
                requests,
              )
            ? "advanceFee"
            : undefined;
  const directed =
    /\b(verify|update|login|log in|sign in|click|visit|pay|claim|open|unlock|activate|confirm)\b/i.test(
      requests,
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
    claimedBrand: brand?.name,
    accountThreatLanguage,
    kycRequestLanguage,
    urgencyLanguage,
    requestedAction: actionSchema.optional().parse(action),
    spoofedDomainCheck: checks.find((x) => x.mismatch) ?? checks[0],
  };
}
