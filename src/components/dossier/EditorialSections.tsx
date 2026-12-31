import { TiltCard } from "../scene/TiltCard";
import { PixelBadgeIcon, PixelMark } from "../pixel/PixelIcons";

const CHAMBERS = [
  {
    roman: "I",
    kind: "bailiff" as const,
    title: "Bailiff",
    sub: "Intake & Claim Extraction",
    body: "Parses raw forwarded messages, webpage URLs via Firecrawl, or YouTube reels via Supadata into structured entity, return, urgency, and regulator claims.",
    tag: "firecrawl · supadata",
  },
  {
    roman: "II",
    kind: "registrar" as const,
    title: "Registrar",
    sub: "Legal Entity Verification",
    body: "Queries the Global Legal Entity Identifier Foundation registry to confirm active legal status, while labeling missing enrichment credentials honestly.",
    tag: "gleif · companyenrich · apollo",
  },
  {
    roman: "III",
    kind: "quant" as const,
    title: "Quant",
    sub: "Deterministic Return Math",
    body: "Annualizes promised daily, weekly, or monthly returns against live FX, equity, or crypto observations so disproportionate claims stand out clearly.",
    tag: "frankfurter · finnhub · coingecko",
  },
  {
    roman: "IV",
    kind: "investigator" as const,
    title: "Investigator",
    sub: "Cross-Source Corroboration",
    body: "Searches live web records and encyclopedic context for fraud warnings or official regulatory records, failing over automatically when a primary stalls.",
    tag: "tavily → exa · wikipedia",
  },
];

export function EditorialSections() {
  return (
    <>
      {/* Four Chambers 2x2 Pixel Grid */}
      <section
        id="how-it-works"
        className="border-t-2 border-[var(--ink-border)] bg-white py-20 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-block border-2 border-[var(--ink-border)] bg-[#dbeafe] px-2.5 py-0.5 font-pixel text-[10px] text-[var(--border-strong)]">
              PROCEDURE
            </span>
            <h2 className="mt-4 text-[clamp(2rem,3.8vw,3.1rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--text)]">
              Four parallel blocks inspect every filing.
            </h2>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">
              Each trial discovers compatible API routes dynamically through
              Produck{" "}
              <code className="border border-[var(--border)] bg-[var(--bg-deep)] px-1.5 py-0.5 font-mono text-xs text-[var(--text)]">
                POST /api/v1/search
              </code>{" "}
              and records every route ID used.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {CHAMBERS.map((chamber) => (
              <TiltCard
                key={chamber.roman}
                maxTiltDeg={3}
                className="pixel-card-blue flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between border-b-2 border-[var(--border)] pb-3">
                    <div className="flex items-center gap-3">
                      <PixelBadgeIcon kind={chamber.kind} className="h-7 w-7" />
                      <span className="font-pixel text-base font-bold text-[var(--accent)]">
                        {chamber.roman}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                      {chamber.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[var(--text)]">
                    {chamber.title}
                  </h3>
                  <p className="mt-0.5 font-pixel text-[10px] text-[var(--accent)]">
                    {chamber.sub}
                  </p>
                  <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                    {chamber.body}
                  </p>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Fault Tolerance Ledger */}
      <section
        id="reliability"
        className="border-t-2 border-[var(--ink-border)] bg-[var(--bg)] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <span className="inline-block border-2 border-[var(--ink-border)] bg-white px-2.5 py-0.5 font-pixel text-[10px] text-[var(--border-strong)] shadow-[2px_2px_0_#60a5fa]">
                RELIABILITY
              </span>
              <h2 className="mt-4 text-[clamp(1.9rem,3.3vw,2.7rem)] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--text)]">
                Outages never become false verdicts.
              </h2>
              <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                External registries rate-limit and stall. Every call runs inside
                a bounded deadline with retries, a circuit breaker, and
                transparent fallback logging.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  metric: "8.0s",
                  title: "Per-attempt deadline",
                  detail:
                    "AbortController timeouts stop any hanging provider from stalling the hearing.",
                },
                {
                  metric: "2×",
                  title: "Jittered retries",
                  detail:
                    "Transient 429 and 5xx faults retry with exponential backoff before failover.",
                },
                {
                  metric: "30s",
                  title: "Circuit breaker",
                  detail:
                    "Two consecutive failures trip a provider circuit for 30 seconds to fail fast.",
                },
                {
                  metric: "1:1",
                  title: "Auditable trace",
                  detail:
                    "Every search, cache hit, simulated 429, and Tavily → Exa switch is logged.",
                },
              ].map((item) => (
                <div key={item.title} className="pixel-card p-5">
                  <div className="font-pixel text-xl font-bold tabular-nums text-[var(--accent)]">
                    {item.metric}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Pixel Footer */}
      <footer className="border-t-2 border-[var(--ink-border)] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <PixelMark className="h-7 w-7" />
            <div>
              <p className="font-pixel text-xs font-bold text-[var(--text)]">
                DOSSIER COURT
              </p>
              <p className="font-mono text-[11px] text-[var(--muted)]">
                Quackathon 2026 · Powered by Produck MCP Router
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 font-pixel text-[10px] text-[var(--text-secondary)]">
            <a
              href="#trial-desk"
              className="transition hover:text-[var(--accent)]"
            >
              Trial Desk
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-[var(--accent)]"
            >
              Chambers
            </a>
            <a
              href="https://github.com/aviraL27/dossier-court"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[var(--accent)]"
            >
              GitHub ↗
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
