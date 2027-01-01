import { z } from "zod";
import { Session } from "../produck/client";
import { extract, webUrl, type Claims } from "./intake";
import {
  chain,
  source,
  exhibit,
  finding,
  type Exhibit,
  type Finding,
} from "./evidence";

import { matchesPattern } from "./patterns";
import { brandAliases, mentions } from "./message-signals";

export function messageExhibits(c: Claims) {
  const items: Exhibit[] = [];
  const check = c.spoofedDomainCheck;
  if (check?.mismatch)
    items.push(
      exhibit(
        "bailiff",
        finding(
          "Link outside known brand domains",
          c.claimedBrand +
            " is named in the message. The destination " +
            check.urlHost.replaceAll(".", "[.]") +
            " falls outside its listed domains (" +
            check.officialDomains.join(", ") +
            ").",
          "PROSECUTION",
          "domainSpoof",
        ),
      ),
    );
  if (c.kycRequestLanguage && c.accountThreatLanguage)
    items.push(
      exhibit(
        "bailiff",
        finding(
          "Account threat tied to verification",
          "The message combines identity or credential verification with a threatened account restriction.",
          "PROSECUTION",
          "kycThreat",
        ),
      ),
    );
  if (c.freezeOrLegalThreatLanguage) {
    const official = c.authorityImpersonationLanguage;
    items.push(
      exhibit(
        "bailiff",
        finding(
          official
            ? "Coercive official or legal threat"
            : "Service suspension or legal threat",
          (official
            ? "The sender invokes an authority and threatens action against the recipient."
            : "The message threatens service restrictions or legal action.") +
            (c.caseReferenceId
              ? " It cites reference " + c.caseReferenceId + "."
              : ""),
          "PROSECUTION",
          official ? "coerciveAuthorityThreat" : "freezeOrLegalThreat",
        ),
      ),
    );
  }
  const actions = {
    credentialDisclosure:
      "Requests disclosure of a private sign-in code or password",
    advanceFee: "Requests an advance payment for a job, delivery or award",
    giftCardPayment: "Requests payment using gift cards",
    remoteAccess: "Requests installation or authorization of remote access",
  };
  if (c.requestedAction)
    items.push(
      exhibit(
        "bailiff",
        finding(
          actions[c.requestedAction],
          "The submitted message contains this request. Confirm the sender using an independent channel.",
          "PROSECUTION",
          c.requestedAction,
        ),
      ),
    );
  return items;
}

export async function intake(session: Session, input: string) {
  const initial = extract(input);
  const url = webUrl(input);
  if (!url)
    return {
      claims: initial,
      exhibits: [
        exhibit("bailiff", finding("Submitted text", input.slice(0, 350))),
        ...messageExhibits(initial),
      ],
    };
  const youtube = initial.inputKind === "youtube";
  let text = "";
  const s = youtube
    ? source(
        "supadata",
        "get video transcript",
        "/transcript",
        { query: { url: url.href, text: true } },
        (v) => {
          const content = z
            .object({
              content: z.union([
                z.string(),
                z.array(z.object({ text: z.string() })),
              ]),
            })
            .parse(v).content;
          text =
            typeof content === "string"
              ? content
              : content.map((x) => x.text).join(" ");
          if (!text.trim()) throw Error();
          return [
            finding(
              "Video transcript",
              text.slice(0, 350),
              "NEUTRAL",
              undefined,
              url.href,
            ),
          ];
        },
      )
    : source(
        "firecrawl",
        "scrape webpage markdown",
        "/scrape",
        { body: { url: url.href, formats: ["markdown"] } },
        (v) => {
          text = z
            .object({
              success: z.literal(true),
              data: z.object({ markdown: z.string().trim().min(1) }),
            })
            .parse(v).data.markdown;
          return [
            finding(
              "Page text",
              text.slice(0, 350),
              "NEUTRAL",
              undefined,
              url.href,
            ),
          ];
        },
        "POST",
      );
  const exhibits = await chain(session, "bailiff", [s]);
  const claims = text ? extract(text.slice(0, 16000), url) : initial;
  return { claims, exhibits: [...exhibits, ...messageExhibits(claims)] };
}
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export async function registrar(session: Session, c: Claims) {
  const jobs: Promise<Exhibit[]>[] = [];
  if (c.entityName) {
    const name = c.entityName;
    jobs.push(
      chain(session, "registrar", [
        source(
          "gleif",
          "list legal entity records by legal name",
          "/lei-records",
          { query: { "filter[entity.legalName]": name, "page[size]": 10 } },
          (v) => {
            const records = z
              .object({
                data: z.array(
                  z.object({
                    id: z.string(),
                    attributes: z.object({
                      entity: z.object({
                        legalName: z.object({ name: z.string() }),
                        status: z.string(),
                      }),
                      registration: z.object({ status: z.string() }),
                    }),
                  }),
                ),
              })
              .parse(v).data;
            const active = records.find(
              (x) =>
                normalize(x.attributes.entity.legalName.name) ===
                  normalize(name) &&
                x.attributes.entity.status === "ACTIVE" &&
                x.attributes.registration.status === "ISSUED",
            );
            return active
              ? [
                  finding(
                    "Active legal identity",
                    active.attributes.entity.legalName.name +
                      " has LEI " +
                      active.id +
                      ". Identity alone does not authenticate this pitch.",
                    "DEFENSE",
                    "active",
                    "https://search.gleif.org/#/record/" +
                      encodeURIComponent(active.id),
                  ),
                ]
              : [
                  finding(
                    "Legal identity unverified",
                    "No exact active LEI match for " +
                      name +
                      " in the returned records.",
                    "UNVERIFIED",
                    records.length ? "unmatched" : "noLei",
                  ),
                ];
          },
        ),
      ]),
    );
  }
  if (c.domain) {
    const domain = c.domain;
    const profile = (schema: z.ZodType<{ name: string }>) => (v: unknown) => [
      finding(
        "Company profile",
        schema.parse(v).name + " returned for " + domain + ".",
      ),
    ];
    jobs.push(
      chain(session, "registrar", [
        source(
          "companyenrich",
          "enrich company domain",
          "/v2/companies/enrich",
          { query: { domain } },
          profile(z.object({ name: z.string() })),
        ),
        source(
          "apollo",
          "enrich organization by domain",
          "/organizations/enrich",
          { query: { domain } },
          profile(
            z
              .object({ organization: z.object({ name: z.string() }) })
              .transform((x) => x.organization),
          ),
        ),
      ]),
    );
  }
  return jobs.length
    ? (await Promise.all(jobs)).flat()
    : [
        exhibit(
          "registrar",
          finding(
            "Entity unspecified",
            "No named firm or domain to check.",
            "UNVERIFIED",
          ),
        ),
      ];
}
export async function market(session: Session, c: Claims) {
  const jobs: Promise<Exhibit[]>[] = [];
  if (c.assetType === "crypto" && c.tickerOrCoin) {
    const coin = c.tickerOrCoin;
    const sources = [
      source(
        "coingecko",
        "simple coin price in USD",
        "/simple/price",
        {
          query: { ids: coin, vs_currencies: "usd", include_24hr_change: true },
        },
        (v) => {
          const quote = z
            .record(
              z.string(),
              z.object({
                usd: z.number().positive(),
                usd_24h_change: z.number().nullable().optional(),
              }),
            )
            .parse(v)[coin];
          return [
            finding(
              "Crypto market snapshot",
              coin +
                " USD " +
                quote.usd +
                "; 24h change " +
                (quote.usd_24h_change ?? "unavailable") +
                (quote.usd_24h_change != null ? "%" : "") +
                ".",
            ),
          ];
        },
      ),
    ];
    if (!["bitcoin", "ethereum", "solana"].includes(coin))
      sources.push(
        source(
          "defillama",
          "latest protocol TVL",
          "/tvl/{protocol}",
          { path_params: { protocol: coin } },
          (v) => [
            finding(
              "Protocol liquidity",
              coin + " TVL USD " + z.number().positive().parse(v) + ".",
            ),
          ],
        ),
      );
    jobs.push(chain(session, "quant", sources));
  } else if (c.assetType !== "crypto") {
    if (c.assetType === "fx" || c.currencyPair) {
      const pair = c.currencyPair ?? { base: "USD", quote: "INR" };
      jobs.push(
        chain(session, "quant", [
          source(
            "frankfurter",
            "get a single exchange rate pair",
            "/rate/{base}/{quote}",
            { path_params: pair },
            (v) => {
              const q = z
                .object({
                  rate: z.number().positive(),
                  date: z.string(),
                  base: z.string(),
                  quote: z.string(),
                })
                .parse(v);
              return [
                finding(
                  "Exchange rate on " + q.date,
                  "1 " +
                    q.base +
                    " = " +
                    q.rate +
                    " " +
                    q.quote +
                    ". Single observation.",
                ),
              ];
            },
          ),
        ]),
      );
    }
    if (c.assetType === "equity" && c.tickerOrCoin) {
      const symbol = c.tickerOrCoin;
      jobs.push(
        chain(session, "quant", [
          source(
            "finnhub",
            "stock quote",
            "/quote",
            { query: { symbol } },
            (v) => {
              const q = z
                .object({
                  current_price: z.number().positive(),
                  percent_change: z.number(),
                  symbol: z.string(),
                })
                .parse(v);
              return [
                finding(
                  "Equity quote",
                  q.symbol +
                    " " +
                    q.current_price +
                    "; daily change " +
                    q.percent_change +
                    "%.",
                ),
              ];
            },
          ),
          source(
            "twelve-data",
            "stock time series",
            "/time_series",
            { query: { symbol, interval: "1day", outputsize: 2 } },
            (v) => {
              const q = z
                .object({
                  values: z
                    .array(
                      z.object({
                        close: z.coerce.number().positive(),
                        datetime: z.string(),
                      }),
                    )
                    .min(2),
                })
                .parse(v).values;
              return [
                finding(
                  "Equity close on " + q[0].datetime,
                  symbol +
                    " " +
                    q[0].close +
                    "; daily change " +
                    ((q[0].close / q[1].close - 1) * 100).toFixed(2) +
                    "%.",
                ),
              ];
            },
          ),
        ]),
      );
    }
  }
  return jobs.length
    ? (await Promise.all(jobs)).flat()
    : [
        exhibit(
          "quant",
          finding(
            "Market check not applicable",
            "No supported market asset was identified in this submission.",
            "UNVERIFIED",
          ),
        ),
      ];
}
const regulators: Record<string, string[]> = {
  RBI: ["rbi.org.in"],
  SEBI: ["sebi.gov.in"],
  SEC: ["sec.gov"],
  FCA: ["fca.org.uk"],
};
export async function investigate(session: Session, c: Claims) {
  const actions = {
    advanceFee: "advance fee",
    credentialDisclosure: "credential disclosure",
    remoteAccess: "remote access support",
    giftCardPayment: "gift card payment",
  };
  const names = [
    c.entityName,
    c.claimedBrand,
    ...brandAliases(c.claimedBrand),
    c.domain,
    c.tickerOrCoin,
  ].filter((name): name is string => !!name);
  const phishing = c.kycRequestLanguage || c.accountThreatLanguage;
  const subject =
    names[0] ??
    (c.requestedAction
      ? actions[c.requestedAction]
      : c.assetType !== "unknown"
        ? c.assetType
        : phishing
          ? "account verification"
          : c.rawText
              .replace(/https?:\/\/\S+|\S+@\S+|\b\S*\d\S*\b/gi, " ")
              .replace(/\s+/g, " ")
              .trim()
              .slice(0, 100) || "unsolicited message");
  const topic = phishing
    ? "KYC fraud phishing scam warning"
    : c.requestedAction
      ? actions[c.requestedAction] + " scam warning"
      : ["crypto", "fx", "equity", "deposit"].includes(c.assetType)
        ? "investor information regulatory warnings"
        : "public information";
  const query = [subject, ...c.regulatorsClaimed, topic].join(" ");
  const read = (v: unknown, pattern = false): Finding[] => {
    const rows = z
      .object({
        results: z.array(
          z.object({
            title: z.string(),
            url: z.string(),
            content: z.string().optional(),
            text: z.string().optional(),
          }),
        ),
      })
      .parse(v).results;
    const findings: Finding[] = [];
    for (const row of rows.slice(0, 5)) {
      const url = webUrl(row.url);
      if (!url) continue;
      const excerpt = (row.content ?? row.text ?? "").slice(0, 400);
      const description = row.title + " " + excerpt;
      if (pattern) {
        if (
          matchesPattern(c, description) &&
          !findings.some((item) => item.evidenceUrl === url.href)
        )
          findings.push(
            finding(
              row.title,
              excerpt || row.title,
              "PROSECUTION",
              "patternWarning",
              url.href,
            ),
          );
        continue;
      }
      const related = names.some((n) => mentions(description, n));
      const riskyMessage =
        c.spoofedDomainCheck?.mismatch ||
        c.requestedAction ||
        c.accountThreatLanguage ||
        c.urgencyLanguage ||
        c.guaranteedLanguage ||
        c.promisedReturnPct !== undefined;
      const warning =
        related &&
        riskyMessage &&
        (!phishing ||
          /\b(kyc|credentials?|otp|phishing|smishing|identity|verification|password)\b/i.test(
            description,
          )) &&
        /\b(scams?|frauds?|fraudulent|warnings?|warned|warns|ponzi|phishing|complaints?|fake|alerted|impersonation|smishing)\b/i.test(
          description,
        );
      const regulator = c.regulatorsClaimed.find((r) =>
        regulators[r]?.some(
          (host) => url.hostname === host || url.hostname.endsWith("." + host),
        ),
      );
      const official =
        related &&
        regulator &&
        /\b(registered|authorised|authorized|licensed)\b/i.test(
          row.title + " " + excerpt,
        ) &&
        !/\b(not|never|unregistered|unauthori[sz]ed|revoked|expired)\b/i.test(
          row.title + " " + excerpt,
        );
      findings.push(
        finding(
          row.title,
          excerpt || row.title,
          warning ? "PROSECUTION" : "NEUTRAL",
          warning ? "warning" : official ? "official:" + regulator : undefined,
          url.href,
        ),
      );
    }
    if (!findings.length && pattern)
      return [
        finding(
          "No matching advisory",
          "The search returned no advisory matching this tactic.",
          "UNVERIFIED",
        ),
      ];
    if (!findings.length) throw Error();
    return findings;
  };
  const webSearch = (query: string, pattern = false) =>
    chain(session, "investigator", [
      source(
        "tavily",
        "search the web",
        "/search",
        { body: { query, max_results: pattern ? 5 : 3 } },
        (v) => read(v, pattern),
        "POST",
      ),
      source(
        "exa",
        "web search",
        "/search",
        {
          body: {
            query,
            numResults: pattern ? 5 : 3,
            ...(pattern && { contents: { text: { maxCharacters: 500 } } }),
          },
        },
        (v) => read(v, pattern),
        "POST",
      ),
    ]);
  const searches = names.length || !c.prevalenceQuery ? [webSearch(query)] : [];
  if (c.prevalenceQuery) searches.push(webSearch(c.prevalenceQuery, true));
  if (!c.entityName) return (await Promise.all(searches)).flat();
  const name = c.entityName;
  const wiki = chain(session, "investigator", [
    source(
      "wikipedia",
      "page summary by title",
      "/page/summary/{title}",
      { path_params: { title: name } },
      (v) => {
        const page = z
          .object({
            title: z.string(),
            extract: z.string().min(1),
            content_urls: z.object({
              desktop: z.object({ page: z.httpUrl() }),
            }),
          })
          .parse(v);
        return [
          finding(
            page.title,
            page.extract.slice(0, 350),
            "NEUTRAL",
            normalize(page.title) === normalize(name)
              ? "established"
              : undefined,
            page.content_urls.desktop.page,
          ),
        ];
      },
    ),
  ]);
  return (await Promise.all([...searches, wiki])).flat();
}
