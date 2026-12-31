import { TiltCard } from "../scene/TiltCard";

const CHAMBERS = [
  {
    roman: "I",
    title: "Bailiff",
    sub: "Intake & Claim Extraction",
    body: "Parses raw forwarded pitches, webpage URLs via Firecrawl, or YouTube reels via Supadata into structured entity, return, urgency, and regulator claims.",
    tag: "firecrawl · supadata",
  },
  {
    roman: "II",
    title: "Registrar",
    sub: "Legal Entity Verification",
    body: "Queries the Global Legal Entity Identifier Foundation (GLEIF) registry to confirm active legal status, while labeling missing enrichment keys honestly.",
    tag: "gleif · companyenrich · apollo",
  },
  {
    roman: "III",
    title: "Quant",
    sub: "Deterministic Return Math",
    body: "Annualizes promised daily, weekly, or monthly yields against live FX, equity, or crypto observations so impossible promises stand out immediately.",
    tag: "frankfurter · finnhub · coingecko",
  },
  {
    roman: "IV",
    title: "Investigator",
    sub: "Cross-Source Corroboration",
    body: "Searches live web records and encyclopedic context for fraud warnings or official regulatory authorization, with instant failover if the primary stalls.",
    tag: "tavily → exa · wikipedia",
  },
] as const;

export function EditorialSections() {
  return (
    <>
      {/* Classical Columns Band: The Four Chambers */}
      <section
        id="how-it-works"
        className="relative overflow-hidden border-t border-[var(--border)] py-24 lg:py-32"
      >
        <img
          src="/images/agora-relief.jpg"
          alt=""
          aria-hidden="true"
          className="classical-filter pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div
          aria-hidden="true"
          className="engraving-scanlines pointer-events-none absolute inset-0 opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--bg)] via-[var(--bg)]/55 to-[var(--bg)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
              Procedure · Live Multi-Service Orchestration
            </p>
            <h2 className="font-poster gold-text mt-3 text-4xl font-semibold sm:text-5xl lg:text-6xl">
              The Four Chambers
            </h2>
            <div className="gold-rule mx-auto mt-5 max-w-xs" />
            <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Every trial dynamically discovers compatible routes through Produck{" "}
              <code className="font-mono text-[var(--accent-bright)]">
                POST /api/v1/search
              </code>{" "}
              and cross-examines the pitch across four parallel roles.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CHAMBERS.map((chamber) => (
              <TiltCard
                key={chamber.roman}
                maxTiltDeg={4}
                className="temple-frame corner-ticks flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                    <span className="font-classical text-2xl font-semibold text-[var(--accent)]">
                      {chamber.roman}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                      Chamber
                    </span>
                  </div>
                  <h3 className="font-poster mt-5 text-2xl font-semibold text-[var(--text)]">
                    {chamber.title}
                  </h3>
                  <p className="font-classical mt-1 text-xs uppercase tracking-[0.14em] text-[var(--accent)]/90">
                    {chamber.sub}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {chamber.body}
                  </p>
                </div>
                <p className="mt-6 border-t border-[var(--border)] pt-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  {chamber.tag}
                </p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Reliability Doctrine Band */}
      <section
        id="reliability"
        className="relative border-t border-[var(--border)] bg-[var(--bg-deep)] py-24 lg:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/40 to-transparent"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--accent)]">
                Lex Fidelis · Fault Tolerance
              </p>
              <h2 className="font-poster gold-text mt-3 text-4xl font-semibold sm:text-5xl">
                Built To Hold When APIs Break
              </h2>
              <div className="gold-rule mt-5 max-w-[180px]" />
              <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                External sources rate-limit, stall, and vanish. Dossier Court treats
                resilience as part of the verdict — never crashing a trial or scoring
                an outage against an entity.
              </p>
            </div>

            <div className="grid gap-px overflow-hidden border border-[var(--border)] bg-[var(--border)] sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  metric: "8.0s",
                  title: "Per-Attempt Deadline",
                  detail:
                    "Bounded AbortController timeouts prevent any hanging upstream provider from stalling the hearing.",
                },
                {
                  metric: "2×",
                  title: "Jittered Retries",
                  detail:
                    "Transient 429 and 5xx faults retry with exponential backoff and full jitter before escalating.",
                },
                {
                  metric: "30s",
                  title: "Circuit Breaker",
                  detail:
                    "Two consecutive transient failures trip a provider circuit for 30 seconds to fail fast into fallback.",
                },
                {
                  metric: "1:1",
                  title: "Auditable Failover",
                  detail:
                    "Every search, cache hit, simulated 429, and Tavily → Exa switch is recorded verbatim in the trace.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-[var(--surface)] p-6 transition hover:bg-[var(--surface-elevated)]"
                >
                  <div className="font-classical tabular-nums text-3xl font-semibold text-[var(--accent)]">
                    {item.metric}
                  </div>
                  <h3 className="font-poster mt-2 text-lg tracking-wide text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dramatic Classical Footer Band (Hermes-style full-bleed closing temple plate) */}
      <footer className="relative overflow-hidden border-t border-[var(--border)] pt-24 pb-12">
        <img
          src="/images/agora-relief.jpg"
          alt=""
          aria-hidden="true"
          className="classical-filter pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom opacity-30"
        />
        <div
          aria-hidden="true"
          className="engraving-scanlines pointer-events-none absolute inset-0 opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg-deep)] via-[var(--bg)]/65 to-[var(--bg)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--accent)]">
              Fiat Justitia · Quackathon 2026
            </p>
            <div className="font-classical gold-text mt-4 select-none text-[clamp(2.6rem,8vw,6.8rem)] font-bold leading-none tracking-[0.08em] opacity-90">
              DOSSIER COURT
            </div>
            <div className="gold-rule mx-auto mt-8 max-w-md" />
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 text-xs text-[var(--muted)] sm:flex-row">
            <p className="font-mono">
              Powered by{" "}
              <span className="text-[var(--accent)]">Produck Hosted MCP Router</span>{" "}
              · Dynamic <code className="text-[var(--text-secondary)]">/search</code>{" "}
              &amp; <code className="text-[var(--text-secondary)]">/call</code>
            </p>
            <div className="flex items-center gap-6 font-mono uppercase tracking-[0.14em]">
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
        </div>
      </footer>
    </>
  );
}
