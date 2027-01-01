# Dossier Court

> **Put a suspicious message on trial.**  
> A deterministic, evidence-first verification workbench built for **Produck Quackathon 2026** (Dec 30, 2026 – Jan 1, 2027).

![Next.js 16](https://img.shields.io/badge/Next.js-16.5.3-0F172A?style=flat-square&logo=next.js)
![React 19](https://img.shields.io/badge/React-19.3.1-2563EB?style=flat-square&logo=react)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9.3-1D4ED8?style=flat-square&logo=typescript)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.3.5-38BDF8?style=flat-square&logo=tailwindcss)
![Zod 4](https://img.shields.io/badge/Zod-4.6.7-059669?style=flat-square)
![Node 22](https://img.shields.io/badge/Node-22+-15803D?style=flat-square&logo=node.js)
![Tests](https://img.shields.io/badge/tests-17%2F17_passing-059669?style=flat-square)

Paste a **forwarded message**, **webpage URL**, or **YouTube link**. Dossier Court dynamically discovers compatible API routes through the [Produck](https://agentic.tryproduck.com) gateway, runs four courtroom chambers in parallel with retries, circuit breakers, caching, and automatic fallbacks, and returns a cited dossier complete with:

- **Extracted claims** (brand, entity, domain, ticker/coin, return promise, regulator claims, scam action flags)
- **Numbered Exhibits (`Exhibit A`–`Z`)** with exact provider route IDs, stances, and primary source links
- **Quant Reality Check** annualizing promised returns against labeled FX/equity reference bands
- **Deterministic Risk Score (0–100)** and verdict (`HIGH RISK`, `SUSPICIOUS`, `INCONCLUSIVE`, or `LIKELY LEGITIMATE`)
- **Prosecution & Defense briefs** referencing exact Exhibit IDs
- **Copyable Family Reality Check Card** formatted for WhatsApp / SMS
- **Live Reliability & Failover Trace** exposing every cache hit, retry, backoff, circuit state, and fallback hop

![Dossier Court Hero](docs/screenshots/01-hero.png)

---

## Table of Contents

- [Screenshots](#screenshots)
- [Architecture](#architecture)
  - [Trial Pipeline](#trial-pipeline)
  - [Resilience, Circuit Breaker & Failover](#resilience-circuit-breaker--failover)
  - [Dynamic Route Discovery Sequence](#dynamic-route-discovery-sequence)
  - [Courtroom Chambers & Provider Matrix](#courtroom-chambers--provider-matrix)
- [Deterministic Scoring & Verdict Logic](#deterministic-scoring--verdict-logic)
- [Scam & Brand Impersonation Engine](#scam--brand-impersonation-engine)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Testing & Failover Demo](#testing--failover-demo)
- [Project Structure](#project-structure)
- [Design System](#design-system)
- [Verification & Contracts](#verification--contracts)

---

## Screenshots

### Trial Desk & Fault Injection Controls
Pick one of the three built-in fixtures (**Guaranteed FX bot**, **DeFi yield pitch**, or **Public company reference**), paste any custom pitch or URL, and optionally inject a live demo fault (`Tavily 429 → Exa failover` or `CompanyEnrich timeout`).

![Trial Desk](docs/screenshots/02-trial-desk.png)

### Four Parallel Chambers
Each filing is inspected concurrently by four courtroom roles backed by Produck dynamic route discovery.

![Four Parallel Chambers](docs/screenshots/03-chambers.png)

### Verdict Banner, Role Cards & Quant Reality Check
Live run on the **Guaranteed FX bot** fixture with **Simulate Tavily 429 → Exa failover** enabled: **90/100 `HIGH RISK`**, **5 routes found**, **9 exhibits**, **1 retry**, **1 fallback**, real **1 USD = 93.56 INR** quote, and **1,095%/yr** simple annual return (**136.9× reference baseline**).

![Verdict and Quant Reality Check](docs/screenshots/04-trial-verdict.png)

### Reliability & Failover Trace
Every attempt is logged with role, phase (`search`, `execute`, `fallback`, `cache`), provider transition (`tavily → exa`), attempt number, HTTP/circuit status, latency in `ms`, and detail message.

![Reliability and Failover Trace](docs/screenshots/05-reliability-trace.png)

### Numbered Exhibits (`Exhibit A`–`H`)
Every piece of evidence is numbered, tagged with a stance (`NEUTRAL`, `PROSECUTION`, `DEFENSE`, `UNVERIFIED`, `DEGRADED`), stamped with its exact Produck `routeId`, and linked to the primary source URL when available.

![Numbered Exhibits](docs/screenshots/06-exhibits.png)

<details>
<summary><b>View Full-Page Trial Report Capture</b></summary>

![Full-Page Trial Report](docs/screenshots/07-full-page-report.png)

</details>

---

## Architecture

Dossier Court separates **evidence collection** (dynamic Produck tool discovery + resilient HTTP execution) from **deterministic assessment** (rule-based extraction, return math, and point-by-point scoring). Even when every external provider is offline or rate-limited, the app still returns a structured, cited report — and marks missing checks honestly as `UNVERIFIED` or `DEGRADED` instead of hallucinating or silently passing.

### Trial Pipeline

```mermaid
flowchart TD
    A["User Input (Text / Webpage URL / YouTube URL)"] --> B["POST /api/trial\n(Zod validation: 1–16,000 chars)"]
    B --> C["Bailiff: Intake & Extraction\n(src/lib/court/roles.ts + intake.ts)"]
    C -->|"Webpage URL"| C1["Firecrawl\nPOST /scrape"]
    C -->|"YouTube URL"| C2["Supadata\nGET /transcript"]
    C -->|"Plain Text"| C3["Direct Inspection\n(Never scrapes embedded links)"]
    C1 --> D["Optional LLM Name Fallback\n(src/lib/court/enhance.ts)"]
    C2 --> D
    C3 --> D
    D -->|"Only fills missing verbatim entityName"| E{"Promise.allSettled\nParallel Chambers"}

    E --> R["Registrar\nGLEIF -> CompanyEnrich -> Apollo"]
    E --> Q["Quant\nFrankfurter / Finnhub -> Twelve Data\nCoinGecko -> DeFiLlama"]
    E --> I["Investigator\nTavily -> Exa + Wikipedia"]

    R --> G["Collect & Number Exhibits\n(Exhibit A, B, C, ...)"]
    Q --> G
    I --> G
    C --> G

    G --> M["Quantify Promised Returns\n(Simple & Compound Annualized %)"]
    M --> V["Deterministic Verdict Engine\n(assess + card in verdict.ts)"]
    V --> O["TrialReport JSON\nVerdict + Briefs + WhatsApp Card + Trace"]
```

### Resilience, Circuit Breaker & Failover

All external calls flow through `Session.call()` (`src/lib/produck/client.ts`) and `resilient()` (`src/lib/produck/resilience.ts`):

- **Per-attempt timeout:** `8,000 ms` via `AbortSignal.timeout(8000)`
- **Jittered exponential backoff:** Transient failures (`429`, `500`, `502`, `503`, `504`, `TIMEOUT`, `NETWORK_ERROR`, `INJECTED_429`, `INJECTED_TIMEOUT`) retry up to **3 attempts** with backoff `250 * 2^(attempt - 1) * (0.5 + rand * 0.5) ms`
- **Circuit breaker:** **2 consecutive transient failures** open a provider's circuit for **30 seconds**. After cooldown, a single `HALF_OPEN` probe is allowed.
- **Process-local TTL caches:**
  - Discovery (`/search`) cached for **15 minutes** (`900,000 ms`)
  - Successful execution (`/call`) cached for **10 minutes** (`600,000 ms`)
  - Max 400 entries with FIFO eviction
- **Demo fault isolation:** Fault injection uses a **trial-local** `Breaker` instance (`this.simulated`) and bypasses successful execution cache entries, so a demo `Tavily 429` never pollutes real production circuits.

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> CLOSED : Success / 1st transient failure
    CLOSED --> OPEN : 2nd consecutive transient failure\n(openUntil = now + 30s)
    OPEN --> OPEN : Call blocked (CIRCUIT_OPEN)
    OPEN --> HALF_OPEN : Cooldown elapsed\n(1 probe allowed)
    HALF_OPEN --> CLOSED : Probe succeeds
    HALF_OPEN --> OPEN : Probe fails
```

### Dynamic Route Discovery Sequence

Dossier Court never hardcodes upstream API URLs. Every connector discovers a compatible route ID via Produck `/search` and executes that exact ID via Produck `/call`, redacting the API key from response parsing.

```mermaid
sequenceDiagram
    participant C as Chamber (e.g. Investigator)
    participant S as Session (client.ts)
    participant Cache as TTL Cache
    participant CB as Breaker
    participant P as Produck Gateway

    C->>S: call("investigator", tavilyConnector)
    S->>Cache: Check search cache (15m TTL)
    alt Cache miss
        S->>CB: enter("tavily")
        S->>P: POST /api/v1/search { provider, query }
        P-->>S: { candidates: [{ routeId, providerId, path, method }] }
        S->>Cache: Store candidates
    end
    S->>CB: enter("tavily")
    alt Normal / Live run
        S->>P: POST /api/v1/call { route_id, body/query/path_params }
        P-->>S: { status, body }
    else Fault injected (e.g. Tavily 429)
        S-->>S: Throw INJECTED_429 -> retry -> CIRCUIT_OPEN
    end
    Note over C,S: chain() catches failure and falls back
    C->>S: call("investigator", exaConnector, fallbackFrom="tavily")
    S->>P: POST /api/v1/call { route_id: "exa:post:/search", ... }
    P-->>S: { status: 200, body: { results: [...] } }
    S-->>C: Return Exhibit[] with routeId & trace
```

### Courtroom Chambers & Provider Matrix

| Chamber | Role | Primary Provider | Fallback Provider(s) | Route Path & Method | Purpose |
| --- | --- | --- | --- | --- | --- |
| **I. Bailiff** | Claim Intake | `firecrawl` (URL) / `supadata` (YouTube) | Local text extractor | `POST /scrape` · `GET /transcript` | Ingests webpage markdown or video transcript (16k cap) and runs message signal checks. Never scrapes links embedded inside plain-text messages. |
| **II. Registrar** | Legal Identity | `gleif` | `companyenrich` → `apollo` (domain) | `GET /lei-records` · `GET /v2/companies/enrich` · `GET /organizations/enrich` | Checks active `ISSUED` LEI records by legal name. Flags 401 enrichment credentials honestly as `UNVERIFIED` instead of `DEGRADED`. |
| **III. Quant** | Market & Return Math | `frankfurter` (FX) · `finnhub` (Equity) · `coingecko` (Crypto) | `twelve-data` (Equity) · `defillama` (DeFi TVL) | `GET /rate/{base}/{quote}` · `GET /quote` · `GET /time_series` · `GET /simple/price` · `GET /tvl/{protocol}` | Fetches live market observations and computes simple/compound annualized returns vs. labeled reference baselines (FX: 8%, Equity: 11%). |
| **IV. Investigator** | Web & Warnings | `tavily` | `exa` · `wikipedia` (parallel summary) | `POST /search` · `POST /search` · `GET /page/summary/{title}` | Searches web results for fraud/phishing/regulatory warnings matching the named entity/brand and fetches encyclopedic reference summaries. |

> **Important Note on Identity:** An active LEI confirms that a legal entity exists in the GLEIF registry. It **never** authenticates that the sender of a forwarded message represents that entity.

---

## Deterministic Scoring & Verdict Logic

All scoring is computed deterministically in [`src/lib/court/verdict.ts`](src/lib/court/verdict.ts) and clamped to `[0, 100]`. An optional LLM key (OpenRouter/OpenAI) is used *only* when the heuristic finds no entity name, and only accepts a name copied verbatim from the input — scoring never depends on an LLM.

| Factor | Points | Trigger Condition |
| --- | :---: | --- |
| High-risk requested action | `+45` | Asks for OTP/password/CVV/PIN, advance fee (job/delivery/prize), gift card payment, or remote access (`AnyDesk`/`TeamViewer`). |
| Domain outside brand domains | `+35` | Names a known brand (e.g. SBI, HDFC, RBI, Amazon, FedEx) and directs user to a link outside its official domains. |
| Promised return exceeds threshold | `+30` | Simple annualized return `> 50%` or `> 5×` the asset reference baseline (FX 8%, Equity 11%). |
| KYC / verification + account threat | `+25` | Pairs verification language (`KYC`, `PAN`, `Aadhaar`, `OTP`) with suspension/block threats. |
| Guarantee / no-loss language | `+20` | Financial pitch contains `guaranteed`, `risk-free`, `no loss`, `100% safe`, or `RBI/SEBI approved`. |
| Search warning names the subject | `+20` | Live web search returns a warning/scam/phishing report referencing the named entity/brand. |
| High-pressure urgency | `+15` | Phrases like `limited slots`, `DM now`, `today only`, `last chance`, `within X hours`, `urgent`. |
| Unverified regulated firm | `+15` | Claims a regulator (`RBI`, `SEBI`, `FCA`, `SEC`) with no matching active LEI record. |
| Missing official regulator evidence | `+10` | Search succeeded, but no official regulator domain (`rbi.org.in`, `sebi.gov.in`, `sec.gov`, `fca.org.uk`) confirms the claim. |
| Active LEI + public reference | `-20` | Both active GLEIF LEI and matching Wikipedia page exist, with no spoof/threat/action flags. |
| Conservative financial claim | `-10` | Financial pitch with annualized return `≤ 20%`, no urgency, no guarantee, no threat/spoof. |

### Verdict Thresholds

| Score / Condition | Verdict |
| --- | --- |
| `>= 70` | **`HIGH RISK`** |
| `45 – 69` | **`SUSPICIOUS`** |
| `25 – 44` — *or* insufficient evidence (no active LEI + reference, no live search, or any positive risk factor) | **`INCONCLUSIVE`** |
| `< 25` with verified identity, completed search, and zero adverse factors | **`LIKELY LEGITIMATE`** |

---

## Scam & Brand Impersonation Engine

[`src/lib/court/message-signals.ts`](src/lib/court/message-signals.ts) includes a built-in registry of **20 high-target brands & institutions** (banks, payment rails, government bodies, logistics, and e-commerce):

- **Indian Banking & Payments:** State Bank of India (`SBI`/`YONO`), HDFC Bank, ICICI Bank, Axis Bank, Kotak Mahindra Bank, Punjab National Bank (`PNB`), Bank of Baroda (`BOB`), Reserve Bank of India (`RBI`), NPCI, Paytm, PhonePe, Google Pay (`GPay`)
- **Public & Logistics:** UIDAI, EPFO, IRCTC, FedEx, DHL
- **Tech & Retail:** Amazon, Flipkart, Microsoft

Safeguards built into signal extraction:
- **Clause-level negation handling** so defensive notices (*"Never share your OTP"*, *"RBI won't ask you to click..."*) are not misclassified as malicious demands.
- **No blind URL scraping** on plain-text messages — suspicious links inside SMS/WhatsApp forwards are analyzed statically by hostname rather than fetched.
- **Subdomain-safe official matching** and suspicious token detection (`kyc`, `verify`, `update`, `login`, `secure`, raw IP addresses, URL shorteners like `bit.ly` / `tinyurl.com` / `t.co`).

---

## API Reference

| Endpoint | Method | Behavior |
| --- | --- | --- |
| `/api/probe` | `GET` | Probes the Produck `/services` catalog (`8s` timeout). Returns `{ connected: true, providers }` or `503`. |
| `/api/fixtures` | `GET` | Returns the 3 built-in demo fixtures (FX bot, DeFi yield pitch, Apple public reference). |
| `/api/trial` | `POST` | Runs the full courtroom pipeline and returns a `TrialReport` JSON payload (`maxDuration = 120`). |

### Example: `POST /api/trial` with Fault Injection

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/api/trial `
  -ContentType "application/json" `
  -Body '{
    "input": "Entity: Meridian Example Capital; Our USD/INR FX bot promises guaranteed 3% daily returns. RBI approved. Limited slots, DM now.",
    "faultInjection": {
      "failProviders": ["tavily"],
      "mode": "429"
    }
  }'
```

**Supported `faultInjection.failProviders`:**  
`tavily`, `exa`, `wikipedia`, `gleif`, `companyenrich`, `apollo`, `firecrawl`, `supadata`, `frankfurter`, `finnhub`, `twelve-data`, `coingecko`, `defillama`  
**Supported `faultInjection.mode`:** `"429"` | `"timeout"`

**Response shape (top-level keys):**
```json
{
  "trialId": "uuid",
  "createdAt": "2027-01-01T06:31:00.000Z",
  "claims": { "...": "extracted Claims object" },
  "discovery": [{ "role": "quant", "provider": "frankfurter", "discoveredRouteId": "...", "candidateCount": 1, "latencyMs": 0 }],
  "exhibits": [{ "id": "Exhibit A", "role": "bailiff", "provider": "court", "routeId": "local", "stance": "NEUTRAL", "headline": "...", "summary": "..." }],
  "quantAnalysis": { "promisedAnnualSimplePct": 1095, "promisedAnnualCompoundPct": 4848272.45, "baselineAnnualPct": 8, "multipleVsBaseline": 136.875 },
  "riskScore": 90,
  "verdict": "HIGH RISK",
  "factors": [{ "reason": "...", "points": 30, "exhibitId": "Exhibit I" }],
  "prosecutorBrief": ["..."],
  "defenseBrief": ["..."],
  "whatsappCard": "Family reality check\nHIGH RISK · 90/100\n...",
  "reliabilityTrace": [{ "role": "investigator", "phase": "fallback", "provider": "exa", "fallbackFrom": "tavily", "status": 200 }],
  "stats": { "totalCalls": 3, "fallbacksTriggered": 1, "retriesPerformed": 1, "degradedRoles": ["investigator"], "durationMs": 1610 }
}
```

---

## Getting Started

### Prerequisites
- **Node.js 22+** (tested on `v22.23.0`)
- A **Produck API key** (configured in `.env`)

### Installation & Local Run

1. **Copy the environment template** and add your credentials:
   ```bash
   cp .env.example .env
   ```
   ```env
   PRODUCK_API_KEY=YOUR_PRODUCK_API_KEY
   PRODUCK_BASE_URL=https://agentic.tryproduck.com/api/v1
   PRODUCK_MCP_URL=https://agentic.tryproduck.com/mcp
   ```
   *(Optional)* Add `OPENROUTER_API_KEY` or `OPENAI_API_KEY` to enable verbatim entity-name extraction when the heuristic finds no organization name.

2. **Install dependencies:**
   ```bash
   npm ci --cache .cache/npm
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000**.

---

## Testing & Failover Demo

### Quick UI Walkthrough
1. **Guaranteed FX bot** — Click the fixture button and click **Run Trial** to see annualized return math (`1,095%/yr`), LEI check, live USD/INR FX rate, regulatory warnings, and the copyable WhatsApp Family Reality Check Card.
2. **Tavily 429 → Exa Failover Demo** — With the FX fixture loaded, set **Fault Test** to **Simulate Tavily 429 → Exa failover** and click **Run Trial**. Watch the **Reliability & Failover Trace** record `INJECTED_429` × 2, `CIRCUIT_OPEN`, and the automatic `tavily → exa` fallback returning real search exhibits.
3. **DeFi yield pitch** — Tests CoinGecko + DeFiLlama protocol TVL resolution and crypto return flagging.
4. **Public company reference** — Tests Apple Inc. (`NASDAQ: AAPL`, `apple.com`) with active LEI + Wikipedia cross-checking and Finnhub/Twelve Data quotes.

### Automated Commands

| Command | Description |
| --- | --- |
| `npm test` | Runs all **17** unit & integration tests via `tsx --test tests/*.test.ts`. |
| `npm run typecheck` | Runs strict TypeScript checking (`tsc --noEmit`). |
| `npm run build` | Verifies the production Next.js 16 build. |
| `npm run smoke` | Runs [`scripts/smoke-test-produck.mjs`](scripts/smoke-test-produck.mjs) against live Produck route contracts using `.env`. |

---

## Project Structure

```text
quackathon/
├── docs/
│   ├── produck-contracts.json      # Checked-in sample request envelopes & observed shapes
│   └── screenshots/                # Live app & failover trace screenshots
├── scripts/
│   ├── probe-request.mjs           # Quick Produck gateway request probe
│   └── smoke-test-produck.mjs      # Live contract discovery & sample invocation check
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── fixtures/route.ts   # GET /api/fixtures
│   │   │   ├── probe/route.ts      # GET /api/probe
│   │   │   └── trial/route.ts      # POST /api/trial
│   │   ├── globals.css             # Pixel grid, bevel buttons, semantic tokens
│   │   ├── layout.tsx              # Space Grotesk, Silkscreen & JetBrains Mono fonts
│   │   └── page.tsx                # Hero, Trial Desk, Fault Test & report mount
│   ├── components/
│   │   ├── dossier/
│   │   │   ├── EditorialSections.tsx # Chambers overview & Reliability metrics
│   │   │   ├── TrialReportView.tsx   # Verdict, Quant bar, Briefs, Trace & Exhibits
│   │   │   └── utils.ts              # Stance/verdict styling & fallback badge helper
│   │   ├── pixel/
│   │   │   └── PixelIcons.tsx        # Crisp inline SVG voxel icons (zero raster images)
│   │   └── scene/
│   │       ├── CourtroomScene.tsx    # Decorative courtroom visual helpers
│   │       ├── ScrollProgress.tsx    # Pixel-step top scroll progress bar
│   │       ├── SmoothScroll.tsx      # Lenis smooth scrolling wrapper
│   │       └── TiltCard.tsx          # Tactile tilt interaction card
│   └── lib/
│       ├── court/
│       │   ├── enhance.ts            # Optional verbatim LLM entity-name fallback
│       │   ├── evidence.ts           # Exhibit schema & fallback chain() runner
│       │   ├── intake.ts             # Zod schemas, URL/asset/return claim extractor
│       │   ├── message-signals.ts    # 20-brand registry, domain spoof & scam signals
│       │   ├── quant.ts              # Simple/compound annualized return math
│       │   ├── roles.ts              # Bailiff, Registrar, Quant, Investigator runners
│       │   ├── trial.ts              # Parallel trial orchestrator & report builder
│       │   └── verdict.ts            # Deterministic risk scorer & WhatsApp card builder
│       ├── produck/
│       │   ├── client.ts             # /search + /call client, TTL cache, Session trace
│       │   └── resilience.ts         # Retry, jittered backoff, timeout & Breaker class
│       └── fixtures.ts               # Built-in FX, DeFi & public equity fixtures
├── tests/
│   ├── court.test.ts               # Extraction, return math, scoring & outage safety
│   ├── produck.test.ts             # Retry, half-open probe, cache & fault isolation
│   ├── scams.test.ts               # SBI phishing, brand matching, negations & demands
│   └── trial.test.ts               # API validation, overlong tokens & offline report
├── DESIGN.md                       # Light-blue & white pixel design system spec
└── package.json
```

---

## Design System

Dossier Court uses a crisp **light-blue and white**, pixelated **Minecraft-inspired** workbench aesthetic documented in full in [`DESIGN.md`](DESIGN.md):

- **Zero raster photos** — all icons and emblems are inline `shape-rendering="crispEdges"` SVG pixel art
- **Typography:** `Space Grotesk` (display/body), `Silkscreen` (pixel accents & badges), `JetBrains Mono` (`tabular-nums` telemetry & route IDs)
- **Tactile UI:** Square `0px` voxel cards with hard offset drop shadows (`4px 4px 0 #60A5FA`), chunky bevel buttons that physically depress on click, and segmented blocky progress bars
- **Color-coded semantic seals:** Red (`HIGH RISK` / `PROSECUTION` / `INJECTED_429` / `CIRCUIT_OPEN`), Amber (`SUSPICIOUS` / `UNVERIFIED`), Emerald (`LIKELY LEGITIMATE` / `DEFENSE` / `200 OK`), Orange (`DEGRADED`)

---

## Verification & Contracts

- **Test suite (`npm test`):** **17/17 passing** — covers extraction, return math edge cases (zero, absent period, compound overflow), URL classification, offline outage scoring, transient retries, single half-open breaker probe, auth no-retry, isolated demo fault injection, exact SBI phishing detection, brand/subdomain spoof checks, clause-level negations, and malformed API payloads.
- **Sample Produck contracts:** Checked into [`docs/produck-contracts.json`](docs/produck-contracts.json), capturing real request envelopes, response shapes, and gateway/upstream statuses. Local full catalog schemas are written to `.cache/contracts/` when running `npm run smoke`.
- **Provider note:** Live provider availability, quotas, and attached credentials can vary between runs; Dossier Court surfaces every upstream status directly in the exhibit list and Reliability & Failover Trace.
