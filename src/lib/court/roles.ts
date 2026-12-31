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

export async function intake(session: Session, input: string) {
  const initial = extract(input);
  const url = webUrl(input);
  if (!url)
    return {
      claims: initial,
      exhibits: [
        exhibit("bailiff", finding("Submitted text", input.slice(0, 350))),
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
  return {
    claims: text ? extract(text.slice(0, 16000), url) : initial,
    exhibits,
  };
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
            "Market unidentified",
            "No supported asset identifier in this pitch.",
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
  const subject =
    c.entityName ?? c.domain ?? c.tickerOrCoin ?? c.rawText.slice(0, 100);
  const query =
    subject +
    " " +
    c.regulatorsClaimed.join(" ") +
    " investor information regulatory warnings";
  const read = (v: unknown): Finding[] => {
    const rows = z
      .object({
        results: z.array(
          z.object({
            title: z.string(),
            url: z.string(),
            content: z.string().optional(),
          }),
        ),
      })
      .parse(v).results;
    const findings: Finding[] = [];
    for (const row of rows.slice(0, 5)) {
      const url = webUrl(row.url);
      if (!url) continue;
      const excerpt = (row.content ?? "").slice(0, 400);
      const related =
        (c.entityName || c.domain) &&
        normalize(row.title + " " + excerpt).includes(normalize(subject));
      const warning =
        related &&
        /\b(scam|fraud|warning|ponzi|phishing|complaints?)\b/i.test(row.title);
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
    if (!findings.length) throw Error();
    return findings;
  };
  const search = chain(session, "investigator", [
    source(
      "tavily",
      "search the web",
      "/search",
      { body: { query, max_results: 3 } },
      read,
      "POST",
    ),
    source(
      "exa",
      "web search",
      "/search",
      { body: { query, numResults: 3 } },
      read,
      "POST",
    ),
  ]);
  if (!c.entityName) return search;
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
  return (await Promise.all([search, wiki])).flat();
}
