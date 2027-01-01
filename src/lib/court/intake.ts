import { z } from "zod";

import { actionSchema, domainCheck, inspectMessage } from "./message-signals";

export const faultSchema = z.object({
  failProviders: z
    .array(
      z.enum([
        "tavily",
        "companyenrich",
        "firecrawl",
        "supadata",
        "apollo",
        "exa",
        "gleif",
        "frankfurter",
        "finnhub",
        "twelve-data",
        "coingecko",
        "defillama",
        "wikipedia",
      ]),
    )
    .max(14),
  mode: z.enum(["429", "timeout"]),
});
export type Fault = z.infer<typeof faultSchema>;
export const trialInput = z.object({
  input: z.string().trim().min(1).max(16000),
  faultInjection: faultSchema.optional(),
});
export const claimsSchema = z.object({
  rawText: z.string(),
  inputKind: z.enum(["url", "youtube", "text"]),
  sourceUrl: z.string().optional(),
  entityName: z.string().optional(),
  domain: z.string().optional(),
  tickerOrCoin: z.string().optional(),
  assetType: z.enum([
    "fx",
    "crypto",
    "equity",
    "deposit",
    "job_fee",
    "kyc_phishing",
    "authority_extortion",
    "unknown",
  ]),
  promisedReturnPct: z.number().optional(),
  returnPeriod: z.enum(["daily", "weekly", "monthly", "yearly"]).optional(),
  guaranteedLanguage: z.boolean(),
  urgencyLanguage: z.boolean(),
  claimedBrand: z.string().optional(),
  accountThreatLanguage: z.boolean().default(false),
  kycRequestLanguage: z.boolean().default(false),
  authorityImpersonationLanguage: z.boolean().default(false),
  freezeOrLegalThreatLanguage: z.boolean().default(false),
  caseReferenceId: z.string().optional(),
  scamSummary: z.string().max(400).optional(),
  scamArchetype: z
    .enum([
      "digital_arrest_extortion",
      "authority_impersonation",
      "account_freeze_threat",
      "kyc_phishing",
      "credential_theft",
      "advance_fee",
      "remote_access",
      "gift_card_payment",
      "investment_guarantee",
      "benign_notice",
      "unknown",
    ])
    .optional(),
  prevalenceQuery: z.string().max(180).optional(),
  aiProvider: z.enum(["groq", "openrouter", "openai"]).optional(),
  spoofedDomainCheck: domainCheck.optional(),
  requestedAction: actionSchema.optional(),
  regulatorsClaimed: z.array(z.string()),
  currencyPair: z.object({ base: z.string(), quote: z.string() }).optional(),
});
export type Claims = z.infer<typeof claimsSchema>;
export function webUrl(text: string) {
  try {
    const url = new URL(text);
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !/\s/.test(text)
    )
      return url;
  } catch {}
}
export function extract(text: string, source?: URL): Claims {
  const url = source ?? webUrl(text);
  const youtube = url && /(^|\.)(youtube\.com|youtu\.be)$/i.test(url.hostname);
  const content = text === url?.href || (!source && url) ? "" : text;
  const signals = inspectMessage(content, youtube ? undefined : url);
  const domain = signals.spoofedDomainCheck?.mismatch
    ? undefined
    : signals.spoofedDomainCheck?.urlHost;
  const name =
    content
      .match(/(?:company|entity|firm)\s*:\s*([^\n;|]{2,80})/i)?.[1]
      ?.trim() ??
    content.match(
      /\b(?:[A-Z][\w'-]* ){1,4}(?:Inc\.?|Bank|Capital|Finance|Investments|Markets|Ltd\.?)\b/,
    )?.[0];
  const pair = content.match(
    /\b(USD|INR|EUR|GBP|JPY|CHF|AUD|CAD)\s*[/\-]\s*(USD|INR|EUR|GBP|JPY|CHF|AUD|CAD)\b/i,
  );
  const ret = content.match(
    /\b(\d+(?:\.\d+)?)\s*%\s*(?:returns?\s*)?(?:(?:per|a|every|each)\s+|\/\s*)?(daily|days?|weekly|weeks?|monthly|months?|yearly|years?|annually|annual|p\.a\.)\b/i,
  );
  const percent = Number(ret?.[1]);
  const hasReturn = Number.isFinite(percent * 365);
  const period = hasReturn ? ret?.[2].toLowerCase() : undefined;
  const coinAliases: Record<string, string> = {
    btc: "bitcoin",
    eth: "ethereum",
    sol: "solana",
    uni: "uniswap",
    ldo: "lido-dao",
    lido: "lido-dao",
    mkr: "maker",
    comp: "compound-governance-token",
    crv: "curve-dao-token",
    link: "chainlink",
    arb: "arbitrum",
    matic: "polygon",
  };
  const cryptoContext = /\b(?:defi|crypto|staking|blockchain)\b/i.test(content);
  const ambiguousCoin = content.match(
    /\b(maker|compound|curve|polygon|link)\b/i,
  )?.[0];
  const coinMatch = content
    .match(
      /\b(bitcoin|btc|ethereum|eth|aave|solana|sol|uniswap|uni|lido|ldo|mkr|comp|crv|chainlink|arbitrum|arb|matic)\b/i,
    )?.[0]
    .toLowerCase();
  const coinName =
    coinMatch ??
    (ambiguousCoin && (cryptoContext || ambiguousCoin === "LINK")
      ? ambiguousCoin.toLowerCase()
      : undefined);
  const coin = coinName ? (coinAliases[coinName] ?? coinName) : undefined;
  const symbol = content.match(
    /(?:\$|ticker[: ]+|NASDAQ:\s*)([A-Z]{1,6})\b/,
  )?.[1];
  const assetType =
    signals.kycRequestLanguage &&
    (signals.accountThreatLanguage || signals.spoofedDomainCheck?.mismatch)
      ? "kyc_phishing"
      : coin || cryptoContext
        ? "crypto"
        : pair || /\b(fx|forex)\b/i.test(content)
          ? "fx"
          : symbol || /\b(stock|shares|equity)\b/i.test(content)
            ? "equity"
            : /deposit/i.test(content)
              ? "deposit"
              : /job|recruit/i.test(content)
                ? "job_fee"
                : signals.authorityImpersonationLanguage &&
                    signals.freezeOrLegalThreatLanguage
                  ? "authority_extortion"
                  : "unknown";
  return claimsSchema.parse({
    rawText: text,
    inputKind: url ? (youtube ? "youtube" : "url") : "text",
    sourceUrl: url?.href,
    domain,
    ...signals,
    entityName: content.match(/(?:company|entity|firm)\s*:/i)
      ? name
      : (signals.claimedBrand ?? name),
    assetType,
    tickerOrCoin: coin ?? symbol,
    promisedReturnPct: hasReturn ? percent : undefined,
    returnPeriod: period
      ? /^d/.test(period)
        ? "daily"
        : /^w/.test(period)
          ? "weekly"
          : /^m/.test(period)
            ? "monthly"
            : "yearly"
      : undefined,
    currencyPair:
      (pair && { base: pair[1].toUpperCase(), quote: pair[2].toUpperCase() }) ||
      undefined,
    guaranteedLanguage:
      /\b(guaranteed?|risk[- ]free|no loss|100% safe|(?:rbi|sebi) approved)\b/i.test(
        content,
      ),
    regulatorsClaimed: [
      ...new Set(
        content.match(/\b(RBI|SEBI|FCA|SEC)\b/gi)?.map((x) => x.toUpperCase()),
      ),
    ],
  });
}
