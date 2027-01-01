import type { Claims } from "./intake";

type Archetype = NonNullable<Claims["scamArchetype"]>;
const patterns = {
  digital_arrest_extortion: [
    "India government advisory digital arrest scam fake police notices and SIM suspension",
    /\bdigital arrest|(?:sim|mobile|account).{0,24}(?:freeze|freezing|suspension|disconnect)|fake (?:cyber\s*crime|police) notice/i,
  ],
  authority_impersonation: [
    "police impersonation scam threats official investigation public warnings",
    /(?:police|authorit\w*|official).{0,24}impersonat|impersonat.{0,24}(?:police|official)/i,
  ],
  account_freeze_threat: [
    "account freeze threats mobile SIM suspension scam warnings",
    /(?:sim|mobile|account).{0,24}(?:freeze|frozen|suspension|disconnect)/i,
  ],
  kyc_phishing: [
    "bank KYC verification phishing SMS scam public advisory",
    /\b(?:kyc|bank verification)\b/i,
  ],
  credential_theft: [
    "verification code OTP credential theft phishing scam warnings",
    /\b(?:otp|password|verification code|credentials?)\b/i,
  ],
  advance_fee: [
    "advance fee payment fraud deposit scam public warnings",
    /\b(?:advance fee|release fee|registration deposit|redelivery fee)\b/i,
  ],
  remote_access: [
    "remote access support impersonation scam public warnings",
    /\b(?:remote access|anydesk|teamviewer)\b/i,
  ],
  gift_card_payment: [
    "gift card payment demands scam public warnings",
    /\bgift cards?\b/i,
  ],
  investment_guarantee: [
    "guaranteed investment return fraud investor warnings public advisory",
    /guaranteed? returns?|investment guarantee/i,
  ],
} satisfies Partial<Record<Archetype, [string, RegExp]>>;

function localPattern(c: Claims): Archetype | undefined {
  if (c.freezeOrLegalThreatLanguage)
    return c.authorityImpersonationLanguage
      ? "digital_arrest_extortion"
      : "account_freeze_threat";
  if (c.assetType === "kyc_phishing") return "kyc_phishing";
  if (c.requestedAction)
    return (
      {
        credentialDisclosure: "credential_theft",
        remoteAccess: "remote_access",
        advanceFee: "advance_fee",
        giftCardPayment: "gift_card_payment",
      } as const
    )[c.requestedAction];
  if (c.guaranteedLanguage && c.promisedReturnPct !== undefined)
    return "investment_guarantee";
}

export function patternContext(c: Claims): Claims {
  const local = localPattern(c);
  const archetype = local ?? c.scamArchetype;
  if (!archetype || archetype === "unknown" || archetype === "benign_notice")
    return { ...c, prevalenceQuery: undefined };
  return {
    ...c,
    scamArchetype: archetype,
    prevalenceQuery:
      c.scamArchetype === archetype && c.prevalenceQuery
        ? c.prevalenceQuery
        : patterns[archetype][0],
  };
}

export function matchesPattern(c: Claims, description: string) {
  const pattern = c.scamArchetype;
  return (
    pattern &&
    pattern !== "unknown" &&
    pattern !== "benign_notice" &&
    patterns[pattern][1].test(description) &&
    /\b(?:scams?|frauds?|fraudulent|extortion|phishing|fake|impersonation|smishing)\b/i.test(
      description,
    )
  );
}

// Only general tactic vocabulary may leave the server as a generated search query.
const vocabulary = new Set(
  (
    Object.values(patterns)
      .map(([query]) => query)
      .join(" ") +
    " how common official advisories warning India cyber crime legal proceedings reported cases alerts news authorities enforcement law"
  )
    .toLowerCase()
    .split(/\s+/),
);
export function genericQuery(query: string) {
  const words = query.toLowerCase().split(/\s+/);
  return (
    words.length >= 6 &&
    words.length <= 14 &&
    words.every((word) => vocabulary.has(word))
  );
}
