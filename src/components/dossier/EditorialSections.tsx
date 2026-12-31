const PROCESS_STEPS = [
  {
    index: "01",
    title: "Intake & Parse",
    body: "The Bailiff extracts entity names, URLs, promised returns, urgency markers, and regulatory claims from raw WhatsApp forwards, links, or pitches.",
  },
  {
    index: "02",
    title: "Dynamic Discovery",
    body: "Before executing any check, Produck discovers compatible live API routes via POST /api/v1/search—never hardcoding brittle vendor paths.",
  },
  {
    index: "03",
    title: "Cross-Examination",
    body: "Registrar, Quant, and Investigator run in parallel to produce numbered exhibits, a weighted risk score, opposing briefs, and a shareable family card.",
  },
] as const;

const RELIABILITY_PILLARS = [
  {
    label: "Adaptive Retries & Circuit Breakers",
    detail:
      "Transient 429s and timeouts trigger bounded retries with backoff. Repeated failures open the circuit so dead providers never stall the courtroom.",
  },
  {
    label: "Live Provider Failover",
    detail:
      "When Tavily returns a rate limit, the Investigator transparently switches to Exa and records the exact fallbackFrom → provider transition in the trace.",
  },
  {
    label: "Honest Degradation Labeling",
    detail:
      "If a verification lane cannot complete—such as a CompanyEnrich timeout—the exhibit is marked DEGRADED rather than inventing confidence or hiding the gap.",
  },
  {
    label: "Auditable Evidence Trail",
    detail:
      "Every scoring factor cites its exhibit ID, every route reports candidate count and latency in tabular mono, and every external source link opens safely.",
  },
] as const;

export function EditorialSections() {
  return (
    <>
      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-t border-[var(--border)] py-16 lg:py-20"
      >
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Courtroom Protocol</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
              How every trial is conducted
            </h2>
          </div>
          <p className="max-w-[44ch] text-sm leading-relaxed text-[var(--muted)]">
            Four specialized roles examine the same claim simultaneously so hype never outpaces evidence.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-3">
          {PROCESS_STEPS.map((step) => (
            <div
              key={step.index}
              className="border-t border-[var(--border-strong)] pt-5"
            >
              <span className="font-mono text-xs tabular-nums text-[var(--accent)]">
                {step.index}
              </span>
              <h3 className="mt-3 font-display text-2xl font-medium tracking-[-0.015em] text-[var(--text)]">
                {step.title}
              </h3>
              <p className="mt-2.5 max-w-[38ch] text-sm leading-relaxed text-[var(--text-secondary)]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Reliability */}
      <section
        id="reliability"
        className="scroll-mt-24 border-t border-[var(--border)] py-16 lg:py-20"
      >
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow">Fault Tolerance</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
              Built for live API weather
            </h2>
            <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Real verification pipelines encounter rate limits, 404s, and slow upstream registries. Use the{" "}
              <span className="font-medium text-[var(--text)]">
                Demo Reliability Test
              </span>{" "}
              control inside the Trial Desk to inject a live{" "}
              <code className="font-mono text-xs text-[var(--accent)]">
                429
              </code>{" "}
              or timeout and inspect the failover trace directly.
            </p>
            <div className="mt-6">
              <a
                href="#trial-desk"
                className="inline-flex items-center gap-2 border-b border-[var(--accent)] pb-1 font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent)] transition hover:text-[var(--accent-hover)]"
              >
                Test in Trial Desk
                <span aria-hidden="true">↑</span>
              </a>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            {RELIABILITY_PILLARS.map((pillar) => (
              <div
                key={pillar.label}
                className="border-t border-[var(--border)] pt-4"
              >
                <h3 className="text-sm font-semibold tracking-tight text-[var(--text)]">
                  {pillar.label}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-8">
        <div className="flex flex-col gap-3 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 items-center justify-center border border-[var(--accent)]/60 font-display text-[11px] font-semibold text-[var(--accent)]"
            >
              D
            </span>
            <span>
              Dossier Court — Live Evidence &amp; Anti-Scam Engine
            </span>
          </div>
          <p className="font-mono text-[11px] text-[var(--muted)]">
            Powered by Produck MCP Router · Not investment advice
          </p>
        </div>
      </footer>
    </>
  );
}
