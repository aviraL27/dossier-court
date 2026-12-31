import { TiltCard } from "../scene/TiltCard";

const CHAMBERS = [
  {
    roman: "I",
    title: "Bailiff",
    sub: "Intake & Claim Extraction",
    body: "Parses raw forwarded messages, webpage URLs via Firecrawl, or YouTube reels via Supadata into structured entity, return, urgency, and regulator claims.",
    tag: "firecrawl · supadata",
  },
  {
    roman: "II",
    title: "Registrar",
    sub: "Legal Entity Verification",
    body: "Queries the Global Legal Entity Identifier Foundation registry to confirm active legal status, while labeling missing enrichment credentials honestly.",
    tag: "gleif · companyenrich · apollo",
  },
  {
    roman: "III",
    title: "Quant",
    sub: "Deterministic Return Math",
    body: "Annualizes promised daily, weekly, or monthly returns against live FX, equity, or crypto observations so disproportionate claims stand out clearly.",
    tag: "frankfurter · finnhub · coingecko",
  },
  {
    roman: "IV",
    title: "Investigator",
    sub: "Cross-Source Corroboration",
    body: "Searches live web records and encyclopedic context for fraud warnings or official regulatory records, failing over automatically when a primary stalls.",
    tag: "tavily → exa · wikipedia",
  },
] as const;

export function EditorialSections() {
  return (
    <>
      {/* Four Chambers (2x2 clean grid, no 3-equal-card row) */}
      <section
        id="how-it-works"
        className="border-t border-[var(--border)] bg-[var(--surface)] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                Procedure
              </p>
              <h2 className="font-editorial mt-3 text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.025em] text-[var(--text)]">
                Four parallel chambers examine every filing.
              </h2>
              <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                Each trial discovers compatible API routes dynamically through
                Produck{" "}
                <code className="rounded bg-[var(--bg-deep)] px-1.5 py-0.5 font-mono text-xs text-[var(--text)]">
                  POST /api/v1/search
                </code>{" "}
                and records the exact route IDs and responses used.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1.5">
                <img
                  src="/images/agora-relief.jpg"
                  alt="Classical fluted Greek columns and carved frieze"
                  className="archival-plate aspect-[16/7] w-full rounded object-cover object-center"
                />
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {CHAMBERS.map((chamber) => (
              <TiltCard
                key={chamber.roman}
                maxTiltDeg={3}
                className="flex h-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] p-6 transition hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-3">
                    <span className="font-editorial text-2xl font-medium text-[var(--accent)]">
                      {chamber.roman}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      {chamber.tag}
                    </span>
                  </div>
                  <h3 className="font-editorial mt-4 text-xl font-medium text-[var(--text)]">
                    {chamber.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[var(--accent)]">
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

      {/* Reliability Doctrine (Asymmetric 5/7 split) */}
      <section
        id="reliability"
        className="border-t border-[var(--border)] bg-[var(--bg)] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                Fault Tolerance
              </p>
              <h2 className="font-editorial mt-3 text-[clamp(1.9rem,3.2vw,2.6rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[var(--text)]">
                Outages never become false verdicts.
              </h2>
              <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                External registries rate-limit and stall. Every call runs inside
                a bounded deadline with retries, a circuit breaker, and
                transparent fallback logging.
              </p>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] lg:col-span-7">
              {[
                {
                  metric: "8.0s",
                  title: "Per-attempt deadline",
                  detail:
                    "AbortController timeouts prevent any hanging upstream provider from blocking the rest of the hearing.",
                },
                {
                  metric: "2×",
                  title: "Jittered retries",
                  detail:
                    "Transient 429 and 5xx failures retry with exponential backoff and full jitter before switching providers.",
                },
                {
                  metric: "30s",
                  title: "Circuit breaker",
                  detail:
                    "Two consecutive transient failures trip a provider circuit for 30 seconds so subsequent requests fail fast.",
                },
                {
                  metric: "1:1",
                  title: "Auditable failover trace",
                  detail:
                    "Every search, cache hit, simulated 429, and Tavily → Exa switch appears verbatim in the report table.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline"
                >
                  <div className="font-mono tabular-nums text-xl font-medium text-[var(--accent)] sm:col-span-2">
                    {item.metric}
                  </div>
                  <div className="sm:col-span-4">
                    <h3 className="text-sm font-semibold text-[var(--text)]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:col-span-6">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Calm Archival Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg-deep)] py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-editorial text-lg font-medium text-[var(--text)]">
              Dossier Court
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
              Quackathon 2026 · Built with Produck hosted MCP router
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono text-xs text-[var(--text-secondary)]">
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
