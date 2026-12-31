# Quackathon 2026

Hackathon workspace for Produck's Quackathon (Dec 30, 2026 – Jan 1, 2027).

## Setup

1. Copy `.env.example` to `.env` and add your Produck API key:
   ```env
   PRODUCK_API_KEY=YOUR_PRODUCK_API_KEY
   PRODUCK_BASE_URL=https://agentic.tryproduck.com/api/v1
   PRODUCK_MCP_URL=https://agentic.tryproduck.com/mcp
   ```
2. From this directory on D:, run `npm ci --cache .cache/npm` with Node 22. Then run `npm run dev` and open the local address printed by Next.js.

## Dossier Court

Paste a forwarded pitch, a webpage URL, or a YouTube URL. Each report contains the extracted claims, numbered exhibits, market observations, annualized return calculations, scoring factors, prosecution and defense briefs, and a copyable family reality check.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/probe` | Checks the Produck service catalog. Returns 503 if unavailable. |
| `GET /api/fixtures` | Returns the FX, DeFi and public-company examples. |
| `POST /api/trial` | Accepts `{"input":"…"}` and returns a complete JSON report. |

For the failover demo, use the FX fixture and select **Simulate Tavily 429**, or pass `"faultInjection":{"failProviders":["tavily"],"mode":"429"}` alongside the input. The trace records simulated attempts, the circuit state, and the fallback search and execution. Demo faults have a trial-local breaker and bypass successful execution cache entries.

### Evidence collection

The server ingests URLs through Firecrawl or Supadata, then runs entity, market, and search checks concurrently. Each connector discovers compatible routes with Produck `/search` and invokes the returned ID with `/call`. The trace records both gateway and upstream failures. Process-local caches retain discovery for 15 minutes and successful results for 10 minutes. Each attempt has an eight-second deadline. Two consecutive transient failures open a provider circuit for 30 seconds.

FX and equity comparisons use labeled annual reference values. Exhibits identify live quotes separately. The scoring breakdown shows how each rule contributed. If the evidence is insufficient, the outcome can be inconclusive even at a low score. An active LEI identifies a legal entity. It does not authenticate a sender.

Extraction works without a language model. Configuring an optional server-side OpenRouter or OpenAI key enables a short entity-name extraction request when the heuristic finds no name. It sends up to 4,000 characters to the configured provider and accepts only names present verbatim in the input.

### Verification

Run `npm test`, `npm run typecheck` and `npm run build`. Run `npm run smoke` to inspect route contracts and make live sample calls using the current credentials. Full catalog schemas are saved locally under `.cache/contracts/`. The checked-in [probe results](docs/produck-contracts.json) record sample request envelopes, observed response shapes, and gateway and upstream statuses. Provider availability can change between runs.
