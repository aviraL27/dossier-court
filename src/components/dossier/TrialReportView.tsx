"use client";

import type { TrialReport } from "../../lib/court/trial";
import { TiltCard } from "../scene/TiltCard";
import {
  formatPct,
  getStanceTokens,
  getTraceStatusTokens,
  successfulFallback,
  ROLE_META,
  VERDICT_STYLE,
} from "./utils";

export interface TrialReportViewProps {
  report: TrialReport;
  onCopySuccess: (message: string) => void;
  onCopyError: (message: string) => void;
}

export function TrialReportView({
  report,
  onCopySuccess,
  onCopyError,
}: TrialReportViewProps) {
  const verdictStyle = VERDICT_STYLE[report.verdict];
  const quant = report.quantAnalysis;
  const maxBar = Math.max(
    quant?.promisedAnnualSimplePct ?? 0,
    quant?.baselineAnnualPct ?? 0,
    1,
  );
  const promisedWidth =
    quant?.promisedAnnualSimplePct != null
      ? Math.max(
          4,
          Math.min(100, (quant.promisedAnnualSimplePct / maxBar) * 100),
        )
      : 0;
  const baselineWidth =
    quant?.baselineAnnualPct != null
      ? Math.max(4, Math.min(100, (quant.baselineAnnualPct / maxBar) * 100))
      : 0;

  return (
    <div className="reveal-up space-y-8">
      {/* Verdict Banner + Metrics */}
      <section
        aria-label="Trial Verdict"
        className="rounded-none border-2 shadow-[4px_4px_0_#60a5fa] bg-[var(--surface)] p-6 lg:p-7"
        style={{ borderColor: verdictStyle.border }}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="inline-flex items-center rounded-none border-2 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{
                  color: verdictStyle.color,
                  backgroundColor: verdictStyle.soft,
                  borderColor: verdictStyle.border,
                }}
              >
                {report.verdict}
              </span>
              <span className="font-mono text-3xl font-semibold tabular-nums text-[var(--text)]">
                {report.riskScore}
                <span className="text-sm font-normal text-[var(--muted)]">
                  /100
                </span>
              </span>
            </div>
            <p className="font-mono text-xs text-[var(--muted)]">
              Trial{" "}
              <span className="tabular-nums text-[var(--text-secondary)]">
                {report.trialId.slice(0, 8)}
              </span>
              <span className="mx-2 text-[var(--border-strong)]">·</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {(report.stats.durationMs / 1000).toFixed(2)}s
              </span>
              <span className="mx-2 text-[var(--border-strong)]">·</span>
              {report.claims.entityName
                ? `Entity: ${report.claims.entityName}`
                : "Entity unspecified"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                [
                  "Routes Found",
                  report.discovery.filter((d) => d.discoveredRouteId).length,
                ],
                ["Exhibits", report.exhibits.length],
                ["Retries", report.stats.retriesPerformed],
                ["Fallbacks", report.stats.fallbacksTriggered],
              ] as const
            ).map(([label, val]) => (
              <div
                key={label}
                className="hairline-well px-4 py-2.5 text-center"
              >
                <div className="font-mono text-xl font-semibold tabular-nums text-[var(--text)]">
                  {val}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Color-coded Risk Meter */}
        <div
          className="mt-6 h-2 w-full overflow-hidden rounded-none border-2 border-[var(--ink-border)] bg-[var(--bg-deep)]"
          role="progressbar"
          aria-valuenow={report.riskScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Risk score meter"
        >
          <div
            className="pixel-bar-mask h-full rounded-none transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(3, Math.min(100, report.riskScore))}%`,
              backgroundColor: verdictStyle.barBg,
            }}
          />
        </div>

        {/* Scoring Factor Chips */}
        {report.factors.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {report.factors.map((f, idx) => {
              const isRisk = f.points > 0;
              return (
                <span
                  key={`${f.reason}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-none border-2 px-2.5 py-1 font-mono text-[11px] tabular-nums"
                  style={{
                    color: isRisk
                      ? "var(--verdict-risk)"
                      : "var(--verdict-safe)",
                    backgroundColor: isRisk
                      ? "var(--verdict-risk-soft)"
                      : "var(--verdict-safe-soft)",
                    borderColor: isRisk
                      ? "var(--verdict-risk-border)"
                      : "var(--verdict-safe-border)",
                  }}
                >
                  <span className="font-semibold">
                    {isRisk ? `+${f.points}` : f.points}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {f.reason}
                  </span>
                  {f.exhibitId && (
                    <span className="text-[var(--muted)]">({f.exhibitId})</span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </section>

      {/* 4 Parallel Role Lanes (TiltCard) */}
      <section aria-label="Courtroom Role Execution">
        <div className="mb-3.5 flex items-baseline justify-between">
          <h2 className="eyebrow">Courtroom Role Execution</h2>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            4 parallel lanes
          </span>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_META.map(({ key, label, desc }) => {
            const items = report.exhibits.filter((e) => e.role === key);
            const roleTrace = report.reliabilityTrace.filter(
              (t) => t.role === key,
            );
            const fallbackUsed = roleTrace.some(successfulFallback);
            const hasDegraded = items.some((e) => e.stance === "DEGRADED");
            const hasPros = items.some((e) => e.stance === "PROSECUTION");
            const hasDef = items.some((e) => e.stance === "DEFENSE");

            const badge = hasDegraded
              ? { label: "DEGRADED", tokens: getStanceTokens("DEGRADED") }
              : fallbackUsed
                ? { label: "FALLBACK OK", tokens: getStanceTokens("FALLBACK") }
                : hasPros
                  ? { label: "FLAGGED", tokens: getStanceTokens("PROSECUTION") }
                  : hasDef
                    ? { label: "VERIFIED", tokens: getStanceTokens("DEFENSE") }
                    : items.every((e) => e.stance === "UNVERIFIED")
                      ? {
                          label: "UNVERIFIED",
                          tokens: getStanceTokens("UNVERIFIED"),
                        }
                      : { label: "OK", tokens: getStanceTokens("NEUTRAL") };

            const providers = [...new Set(items.map((e) => e.provider))];
            const lead = items[0];

            return (
              <TiltCard
                key={key}
                maxTiltDeg={4.5}
                className="flex h-full flex-col justify-between rounded-none border-2 border-[var(--ink-border)] shadow-[4px_4px_0_#93c5fd] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-medium leading-tight text-[var(--text)]">
                        {label}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {desc}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-none border-2 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider"
                      style={{
                        color: badge.tokens.color,
                        backgroundColor: badge.tokens.soft,
                        borderColor: badge.tokens.border,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-medium leading-snug text-[var(--text)]">
                    {lead ? lead.headline : "No exhibit recorded"}
                  </p>
                  {lead && (
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {lead.summary}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-[var(--border)] pt-2.5 font-mono text-[10px] text-[var(--muted)]">
                  {providers.length > 0 ? providers.join(" · ") : "—"}
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* Visual Quant Reality Check Bar */}
      {quant && quant.promisedAnnualSimplePct !== null && (
        <section
          aria-label="Quant Reality Check"
          className="hairline-card p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="eyebrow">Quant Reality Check</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Annualized promise benchmarked against reference market midpoint
              </p>
            </div>
            {quant.multipleVsBaseline != null && (
              <span
                className="rounded-none border-2 px-3 py-1 font-mono text-xs font-semibold tabular-nums"
                style={{
                  color: "var(--verdict-risk)",
                  backgroundColor: "var(--verdict-risk-soft)",
                  borderColor: "var(--verdict-risk-border)",
                }}
              >
                {quant.multipleVsBaseline.toLocaleString("en-US", {
                  maximumFractionDigits: 1,
                })}
                × reference baseline
              </span>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-4 text-xs">
                <span className="text-[var(--text-secondary)]">
                  Promised return (annualized simple)
                </span>
                <span
                  className="font-mono font-semibold tabular-nums"
                  style={{ color: "var(--verdict-risk)" }}
                >
                  {formatPct(quant.promisedAnnualSimplePct)} / yr
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-none border-2 border-[var(--ink-border)] bg-[var(--bg-deep)]">
                <div
                  className="pixel-bar-mask h-full rounded-none transition-all duration-700"
                  style={{
                    width: `${promisedWidth}%`,
                    backgroundColor: "var(--verdict-risk)",
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-4 text-xs">
                <span className="text-[var(--text-secondary)]">
                  {quant.baselineLabel}
                </span>
                <span
                  className="font-mono font-semibold tabular-nums"
                  style={{ color: "var(--verdict-safe)" }}
                >
                  {formatPct(quant.baselineAnnualPct)} / yr
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-none border-2 border-[var(--ink-border)] bg-[var(--bg-deep)]">
                <div
                  className="pixel-bar-mask h-full rounded-none transition-all duration-700"
                  style={{
                    width: `${baselineWidth}%`,
                    backgroundColor: "var(--verdict-safe)",
                  }}
                />
              </div>
            </div>

            {quant.promisedAnnualCompoundPct != null && (
              <p className="border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
                Compounded equivalent:{" "}
                <span className="font-mono tabular-nums text-[var(--text)]">
                  {formatPct(quant.promisedAnnualCompoundPct)} / yr
                </span>{" "}
                — reference midpoint used for comparison only, not investment
                advice.
              </p>
            )}
          </div>
        </section>
      )}

      {(report.claims.scamSummary || report.claims.scamArchetype) && (
        <section aria-label="Scam Pattern and Prevalence" className="hairline-card space-y-3 p-6">
          <h2 className="eyebrow">Scam Pattern &amp; Prevalence</h2>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span className="hairline-well px-2 py-1 uppercase">{report.claims.scamArchetype?.replaceAll("_", " ")}</span>
            <span className="px-2 py-1">{report.claims.aiProvider === "groq" ? "Groq summary" : "Rule-based detection"}</span>
          </div>
          {report.claims.scamSummary && <p>{report.claims.scamSummary}</p>}
          {report.claims.prevalenceQuery && <p className="text-sm">Advisory search &middot; <code>{report.claims.prevalenceQuery}</code></p>}
          {report.exhibits.filter(e => e.signal === "patternWarning").slice(0, 3).map(e => (
            <a className="block text-sm underline" key={e.id} href={e.evidenceUrl} target="_blank" rel="noopener noreferrer">{e.id} &middot; {e.headline}</a>
          ))}
        </section>
      )}

      {/* Prosecution vs Defense Brief Cards */}
      <section
        aria-label="Opposing Briefs"
        className="grid gap-4 md:grid-cols-2"
      >
        <div
          className="rounded-none border-2 shadow-[4px_4px_0_#60a5fa] bg-[var(--surface)] p-6"
          style={{ borderColor: "var(--verdict-risk-border)" }}
        >
          <h2
            className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: "var(--verdict-risk)" }}
          >
            Prosecution Brief
          </h2>
          <ul className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {report.prosecutorBrief.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div
          className="rounded-none border-2 shadow-[4px_4px_0_#60a5fa] bg-[var(--surface)] p-6"
          style={{ borderColor: "var(--verdict-safe-border)" }}
        >
          <h2
            className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: "var(--verdict-safe)" }}
          >
            Defense Brief
          </h2>
          <ul className="list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {report.defenseBrief.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Family WhatsApp Reality Check Card */}
      <section
        aria-label="Family WhatsApp Reality Check Card"
        className="rounded-none border-2 shadow-[4px_4px_0_#60a5fa] bg-[var(--surface)] p-6"
        style={{ borderColor: "color-mix(in oklch, var(--accent) 34%, transparent)" }}
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="eyebrow">Family WhatsApp Reality Check Card</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Ready to forward directly into a family chat
            </p>
          </div>
          <button
            type="button"
            className="rounded-none border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)]/20"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(report.whatsappCard);
                onCopySuccess("Copied family WhatsApp card.");
              } catch {
                onCopyError(
                  "Clipboard blocked — select and copy the card text below.",
                );
              }
            }}
          >
            Copy WhatsApp Card
          </button>
        </div>
        <pre className="hairline-well whitespace-pre-wrap p-4 font-sans text-xs leading-relaxed text-[var(--text-secondary)]">
          {report.whatsappCard}
        </pre>
      </section>

      {/* Produck Dynamic Route Discovery (Open by default) */}
      <section
        aria-label="Produck Dynamic Route Discovery"
        className="hairline-card p-6"
      >
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            className="font-mono text-[11px] font-medium uppercase tracking-[0.18em]"
            style={{ color: "var(--verdict-fallback)" }}
          >
            Produck Dynamic Route Discovery (
            <code className="lowercase">POST /api/v1/search</code>)
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
            {report.discovery.length} discovery calls
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {report.discovery.map((d, idx) => (
            <div
              key={`${d.role}-${d.provider}-${idx}`}
              className="hairline-well px-3 py-2 font-mono text-[11px]"
            >
              <div className="flex items-center gap-2">
                <span className="uppercase text-[var(--muted)]">{d.role}</span>
                <span style={{ color: "var(--verdict-fallback)" }}>
                  {d.provider}
                </span>
                <span className="tabular-nums text-[var(--muted)]">
                  {d.latencyMs}ms
                </span>
              </div>
              <div className="mt-1 text-[var(--text)]">
                {d.discoveredRouteId ?? "no compatible route"}{" "}
                <span className="tabular-nums text-[var(--muted)]">
                  ({d.candidateCount} candidates)
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reliability & Failover Trace Table (Open by default) */}
      <section
        aria-label="Reliability and Failover Trace"
        className="hairline-card p-6"
      >
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="eyebrow text-[var(--text-secondary)]">
            Reliability &amp; Failover Trace
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
            {report.reliabilityTrace.length} events ·{" "}
            {report.stats.retriesPerformed} retries ·{" "}
            {report.stats.fallbacksTriggered} fallbacks
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                <th className="py-2.5 pr-3 font-medium">Role</th>
                <th className="py-2.5 pr-3 font-medium">Phase</th>
                <th className="py-2.5 pr-3 font-medium">Provider</th>
                <th className="py-2.5 pr-3 font-medium">Attempt</th>
                <th className="py-2.5 pr-3 font-medium">Status</th>
                <th className="py-2.5 pr-3 font-medium">Latency</th>
                <th className="py-2.5 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/60">
              {report.reliabilityTrace.map((t) => {
                const statusTokens = getTraceStatusTokens(t.status);
                return (
                  <tr
                    key={t.id}
                    className="text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-elevated)]/50"
                  >
                    <td className="py-2.5 pr-3 uppercase text-[var(--muted)]">
                      {t.role}
                    </td>
                    <td className="py-2.5 pr-3">{t.phase}</td>
                    <td className="py-2.5 pr-3">
                      {t.fallbackFrom ? (
                        <span>
                          <span className="text-[var(--muted)]">
                            {t.fallbackFrom}
                          </span>
                          <span className="mx-1.5 text-[var(--accent)]">→</span>
                          <span style={{ color: "var(--verdict-fallback)" }}>
                            {t.provider}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[var(--text)]">{t.provider}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">#{t.attempt}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className="inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          color: statusTokens.color,
                          backgroundColor: statusTokens.soft,
                          borderColor: statusTokens.border,
                        }}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums text-[var(--muted)]">
                      {t.latencyMs}ms
                    </td>
                    <td className="py-2.5 text-[var(--text-secondary)]">
                      {t.message || t.routeId || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Numbered Exhibits */}
      <section aria-label="Numbered Exhibits" className="hairline-card p-6">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="eyebrow text-[var(--text-secondary)]">
            Numbered Exhibits ({report.exhibits.length})
          </h2>
          <span className="font-mono text-[11px] text-[var(--muted)]">
            Primary source evidence
          </span>
        </div>
        <div className="grid gap-3.5 md:grid-cols-2">
          {report.exhibits.map((e) => {
            const stanceTokens = getStanceTokens(e.stance);
            return (
              <article
                key={e.id}
                className="hairline-well flex flex-col justify-between p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent)]">
                      {e.id}
                    </span>
                    <span
                      className="rounded-none border-2 px-2 py-0.5 font-mono text-[10px] font-semibold"
                      style={{
                        color: stanceTokens.color,
                        backgroundColor: stanceTokens.soft,
                        borderColor: stanceTokens.border,
                      }}
                    >
                      {e.stance}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-medium leading-snug text-[var(--text)]">
                    {e.headline}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {e.summary}
                  </p>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-2.5 font-mono text-[10px] text-[var(--muted)]">
                  <span>
                    {e.role} · {e.provider} · {e.routeId}
                  </span>
                  {e.evidenceUrl && (
                    <a
                      className="underline underline-offset-2 transition hover:opacity-80"
                      style={{ color: "var(--verdict-fallback)" }}
                      href={e.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Source ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
