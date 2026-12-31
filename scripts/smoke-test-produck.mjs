import { mkdir, writeFile } from "node:fs/promises";
import { request } from "./probe-request.mjs";

const pitch = "Apple Inc regulatory investor information";
const probes = [
  [
    "firecrawl:post:/scrape",
    { body: { url: "https://example.com", formats: ["markdown"] } },
  ],
  [
    "supadata:get:/transcript",
    {
      query: { url: "https://www.youtube.com/watch?v=jNQXAC9IVRw", text: true },
    },
  ],
  [
    "gleif:get:/lei-records",
    { query: { "filter[entity.legalName]": "Apple Inc.", "page[size]": 2 } },
  ],
  [
    "companyenrich:get:/v2/companies/enrich",
    { query: { domain: "apple.com" } },
  ],
  ["apollo:get:/organizations/enrich", { query: { domain: "apple.com" } }],
  [
    "frankfurter:get:/rate/{base}/{quote}",
    { path_params: { base: "USD", quote: "INR" } },
  ],
  ["finnhub:get:/quote", { query: { symbol: "AAPL" } }],
  [
    "twelve-data:get:/time_series",
    { query: { symbol: "AAPL", interval: "1day", outputsize: 2 } },
  ],
  [
    "coingecko:get:/simple/price",
    {
      query: {
        ids: "bitcoin",
        vs_currencies: "usd",
        include_24hr_change: true,
      },
    },
  ],
  ["defillama:get:/tvl/{protocol}", { path_params: { protocol: "aave" } }],
  ["tavily:post:/search", { body: { query: pitch, max_results: 3 } }],
  ["exa:post:/search", { body: { query: pitch, numResults: 3 } }],
  [
    "wikipedia:get:/page/summary/{title}",
    { path_params: { title: "Apple Inc." } },
  ],
  ["hackernews:get:/topstories.json", {}],
];
function shape(value) {
  if (Array.isArray(value)) return value.length ? [shape(value[0])] : [];
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, shape(v)]),
    );
  return value === null ? "null" : typeof value;
}
await mkdir(".cache/contracts", { recursive: true });
const rows = [];
for (const [id, args] of probes) {
  try {
    const { value: spec, status } = await request(
      "/routes/" + encodeURIComponent(id),
    );
    if (status !== 200) throw Error("Route inspection HTTP " + status);
    const call = { route_id: id, ...args };
    const result = await request("/call", call);
    const upstream = result.value.status ?? result.status;
    const contract = {
      call,
      http: result.status,
      upstream,
      schema: spec.schema,
      response: shape(result.value),
    };
    await writeFile(
      ".cache/contracts/" + id.split(":")[0] + ".json",
      JSON.stringify(contract, null, 2),
    );
    rows.push({
      call,
      http: result.status,
      upstream,
      response: shape(result.value.body ?? result.value),
    });
    console.log(id, result.status, upstream);
  } catch (error) {
    console.error(id, error.name);
    process.exitCode = 1;
  }
}
await writeFile(".cache/probe-summary.json", JSON.stringify(rows, null, 2));
