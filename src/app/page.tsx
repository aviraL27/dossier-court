"use client";

import { useEffect, useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";

type ProbeState =
  | { state: "loading" }
  | { state: "ok"; providers: number }
  | { state: "down" };

type Notice = { kind: "error" | "success"; text: string } | null;

const ROLE_META = [
  { key: "bailiff", label: "Bailiff", desc: "Claim Intake" },
  { key: "registrar", label: "Registrar", desc: "Legal Entity" },
  { key: "quant", label: "Quant", desc: "Market Math" },
  { key: "investigator", label: "Investigator", desc: "Web & Warnings" },
] as const;

const VERDICT_STYLE: Record<
  TrialReport["verdict"],
  { badge: string; bar: string; border: string }
> = {
  "HIGH RISK": {
    badge: "bg-red-500/20 text-red-300 border-red-500/40",
    bar: "bg-red-500",
    border: "border-red-500/40",
  },
  SUSPICIOUS: {
    badge: "bg-amber-500/20 text-amber-200 border-amber-500/40",
    bar: "bg-amber-400",
    border: "border-amber-500/40",
  },
  INCONCLUSIVE: {
    badge: "bg-slate-500/20 text-slate-200 border-slate-500/40",
    bar: "bg-slate-400",
    border: "border-slate-500/40",
  },
  "LIKELY LEGITIMATE": {
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    bar: "bg-emerald-500",
    border: "border-emerald-500/40",
  },
};

const STANCE_STYLE: Record<string, string> = {
  PROSECUTION: "bg-red-500/15 text-red-300 border-red-500/30",
  DEFENSE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  DEGRADED: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  UNVERIFIED: "bg-amber-500/15 text-amber-200 border-amber-500/30",
  NEUTRAL: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

function formatPct(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M%`;
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
}

function statusPillClass(status: string | number) {
  if (status === "OK" || (typeof status === "number" && status >= 200 && status < 300)) {
    return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  }
  if (String(status).startsWith("INJECTED") || status === "CIRCUIT_OPEN") {
    return "bg-red-500/15 text-red-300 border-red-500/30";
  }
  if (status === 404 || status === 401 || status === "TIMEOUT") {
    return "bg-amber-500/15 text-amber-200 border-amber-500/30";
  }
  return "bg-slate-500/15 text-slate-300 border-slate-500/30";
}

export default function Home() {
  const [input, setInput] = useState("");
  const [fault, setFault] = useState("");
  const [report, setReport] = useState<TrialReport>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [probe, setProbe] = useState<ProbeState>({ state: "loading" });

  useEffect(() => {
    let active = true;
    fetch("/api/probe")
      .then(async (res) => {
        if (!res.ok) throw new Error("down");
        const data = (await res.json()) as { connected?: boolean; providers?: number };
        if (!active) return;
        if (data.connected) {
          setProbe({ state: "ok", providers: data.providers ?? 0 });
        } else {
          setProbe({ state: "down" });
        }
      })
      .catch(() => {
        if (active) setProbe({ state: "down" });
      });
    return () => {
      active = false;
    };
  }, []);

  async function run() {
    setBusy(true);
    setReport(undefined);
    setNotice(null);
    try {
      const response = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input,
          faultInjection: fault
            ? {
                failProviders: [fault],
                mode: fault === "tavily" ? "429" : "timeout",
              }
            : undefined,
        }),
      });
      if (!response.ok) {
        let serverError = "Trial could not run. Check the input and try again.";
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) serverError = payload.error;
        } catch {
          // Keep default error message
        }
        throw new Error(serverError);
      }
      setReport(await response.json());
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Trial unavailable.",
      });
    } finally {
      setBusy(false);
    }
  }

  const verdictStyle = report ? VERDICT_STYLE[report.verdict] : null;
  const quant = report?.quantAnalysis;
  const maxBar = Math.max(
    quant?.promisedAnnualSimplePct ?? 0,
    quant?.baselineAnnualPct ?? 0,
    1,
  );
  const promisedWidth =
    quant?.promisedAnnualSimplePct != null
      ? Math.max(4, Math.min(100, (quant.promisedAnnualSimplePct / maxBar) * 100))
      : 0;
  const baselineWidth =
    quant?.baselineAnnualPct != null
      ? Math.max(4, Math.min(100, (quant.baselineAnnualPct / maxBar) * 100))
      : 0;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300/90">
            Quackathon 2026 · Produck MCP Router
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#f0ebe1] sm:text-5xl">
            Dossier Court
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Put any suspicious investment pitch, URL, or YouTube reel on trial with live multi-service evidence.
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 self-start rounded-full border px-3 py-1.5 font-mono text-xs sm:self-auto ${
            probe.state === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : probe.state === "down"
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-slate-700 bg-slate-900/70 text-slate-300"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              probe.state === "ok"
                ? "bg-emerald-400"
                : probe.state === "down"
                  ? "bg-red-400"
                  : "animate-pulse bg-slate-400"
            }`}
          />
          {probe.state === "ok"
            ? `Produck Connected · ${probe.providers} APIs`
            : probe.state === "down"
              ? "Produck Unavailable"
              : "Checking Produck…"}
        </div>
      </header>

      {/* Intake Panel */}
      <section className="rounded-xl border border-slate-800 bg-[#121a26]/90 p-5 shadow-lg shadow-black/20">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="text-sm font-medium text-slate-200" htmlFor="pitch">
              Forwarded pitch, webpage URL, or YouTube link
            </label>
            <div className="flex flex-wrap gap-2">
              {fixtures.map((f) => (
                <button
                  type="button"
                  key={f.title}
                  onClick={() => {
                    setInput(f.input);
                    setNotice(null);
                  }}
                  className="rounded-md border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-200 transition hover:border-amber-400/60 hover:text-amber-200"
                >
                  {f.title}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="pitch"
            required
            maxLength={16000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste a suspicious WhatsApp forward, guaranteed-return pitch, company URL, or YouTube link…"
            className="w-full rounded-lg border border-slate-700 bg-[#0b1018] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400/70 focus:outline-none"
            rows={4}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-mono uppercase tracking-wider text-slate-400">
                Demo Reliability Test
              </span>
              <select
                className="rounded-md border border-slate-700 bg-[#0b1018] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400/70 focus:outline-none"
                value={fault}
                onChange={(e) => setFault(e.target.value)}
              >
                <option value="">Off (normal live run)</option>
                <option value="tavily">Simulate Tavily 429 → Exa failover</option>
                <option value="companyenrich">Simulate CompanyEnrich timeout</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex items-center justify-center rounded-lg bg-[#d4a054] px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Running live trial…" : "Run Trial"}
            </button>
          </div>
        </form>
      </section>

      {/* Distinct Status / Error Banner */}
      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.kind === "error"
              ? "border-red-500/40 bg-red-500/10 text-red-200"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Loading Skeleton */}
      {busy && (
        <section className="rounded-xl border border-slate-800 bg-[#121a26]/70 p-6">
          <div className="flex items-center gap-3 text-sm text-amber-200">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-amber-400" />
            Discovering live routes via Produck <code className="font-mono">/search</code> and executing parallel courtroom roles…
          </div>
        </section>
      )}

      {/* Trial Report */}
      {report && verdictStyle && (
        <div className="space-y-6">
          {/* Verdict Banner + Metrics */}
          <section
            className={`rounded-xl border bg-[#121a26]/95 p-5 shadow-lg shadow-black/25 ${verdictStyle.border}`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-semibold tracking-wider ${verdictStyle.badge}`}
                  >
                    {report.verdict}
                  </span>
                  <span className="font-mono text-2xl font-bold text-slate-100">
                    {report.riskScore}
                    <span className="text-sm font-normal text-slate-400">/100</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Trial <span className="font-mono text-slate-300">{report.trialId.slice(0, 8)}</span> ·{" "}
                  {(report.stats.durationMs / 1000).toFixed(2)}s ·{" "}
                  {report.claims.entityName ? `Entity: ${report.claims.entityName}` : "Entity unspecified"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Routes Found", report.discovery.filter((d) => d.discoveredRouteId).length],
                  ["Exhibits", report.exhibits.length],
                  ["Retries", report.stats.retriesPerformed],
                  ["Fallbacks", report.stats.fallbacksTriggered],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded-lg border border-slate-800 bg-[#0b1018] px-3 py-2 text-center"
                  >
                    <div className="font-mono text-lg font-semibold text-slate-100">{val}</div>
                    <div className="text-[11px] text-slate-400">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${verdictStyle.bar}`}
                style={{ width: `${Math.max(3, Math.min(100, report.riskScore))}%` }}
              />
            </div>

            {report.factors.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {report.factors.map((f, idx) => (
                  <span
                    key={`${f.reason}-${idx}`}
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] ${
                      f.points > 0
                        ? "border-red-500/30 bg-red-500/10 text-red-200"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    }`}
                  >
                    {f.points > 0 ? `+${f.points}` : f.points} {f.reason}
                    {f.exhibitId ? ` (${f.exhibitId})` : ""}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 4 Parallel Role Lanes */}
          <section>
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
              Courtroom Role Execution
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ROLE_META.map(({ key, label, desc }) => {
                const items = report.exhibits.filter((e) => e.role === key);
                const roleTrace = report.reliabilityTrace.filter((t) => t.role === key);
                const fallbackUsed = roleTrace.some((t) => t.usedFallback && t.phase === "execute");
                const hasDegraded = items.some((e) => e.stance === "DEGRADED");
                const hasPros = items.some((e) => e.stance === "PROSECUTION");
                const hasDef = items.some((e) => e.stance === "DEFENSE");
                const badge = hasDegraded
                  ? { label: "DEGRADED", cls: STANCE_STYLE.DEGRADED }
                  : fallbackUsed
                    ? { label: "FALLBACK OK", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" }
                    : hasPros
                      ? { label: "FLAGGED", cls: STANCE_STYLE.PROSECUTION }
                      : hasDef
                        ? { label: "VERIFIED", cls: STANCE_STYLE.DEFENSE }
                        : items.every((e) => e.stance === "UNVERIFIED")
                          ? { label: "UNVERIFIED", cls: STANCE_STYLE.UNVERIFIED }
                          : { label: "OK", cls: STANCE_STYLE.NEUTRAL };
                const providers = [...new Set(items.map((e) => e.provider))];
                const lead = items[0];

                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#121a26]/90 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-100">{label}</h3>
                          <p className="text-xs text-slate-400">{desc}</p>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-200">
                        {lead ? lead.headline : "No exhibit recorded"}
                      </p>
                      {lead && (
                        <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-400">
                          {lead.summary}
                        </p>
                      )}
                    </div>
                    <div className="mt-3 border-t border-slate-800/80 pt-2 font-mono text-[10px] text-slate-400">
                      {providers.join(" · ")}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Quant Reality Check Bar */}
          {quant && quant.promisedAnnualSimplePct !== null && (
            <section className="rounded-xl border border-slate-800 bg-[#121a26]/90 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
                  Quant Reality Check
                </h2>
                {quant.multipleVsBaseline != null && (
                  <span className="rounded-full border border-red-500/30 bg-red-500/15 px-3 py-0.5 font-mono text-xs font-semibold text-red-200">
                    {quant.multipleVsBaseline.toLocaleString("en-US", {
                      maximumFractionDigits: 1,
                    })}
                    × reference baseline
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">Promised return (annualized simple)</span>
                    <span className="font-mono font-semibold text-red-300">
                      {formatPct(quant.promisedAnnualSimplePct)} / yr
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-red-500"
                      style={{ width: `${promisedWidth}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-300">{quant.baselineLabel}</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {formatPct(quant.baselineAnnualPct)} / yr
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${baselineWidth}%` }}
                    />
                  </div>
                </div>

                {quant.promisedAnnualCompoundPct != null && (
                  <p className="text-xs text-slate-400">
                    Compounded equivalent:{" "}
                    <span className="font-mono text-slate-200">
                      {formatPct(quant.promisedAnnualCompoundPct)} / yr
                    </span>{" "}
                    (reference midpoint used for comparison only, not investment advice).
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Prosecutor vs Defense Brief */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-red-500/25 bg-red-950/15 p-5">
              <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-red-300">
                Prosecution Brief
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-200">
                {report.prosecutorBrief.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-5">
              <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Defense Brief
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-200">
                {report.defenseBrief.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* WhatsApp Card */}
          <section className="rounded-xl border border-amber-500/30 bg-[#121a26]/90 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-amber-300">
                Family WhatsApp Reality Check Card
              </h2>
              <button
                type="button"
                className="rounded-md border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(report.whatsappCard);
                    setNotice({ kind: "success", text: "Copied family WhatsApp card." });
                  } catch {
                    setNotice({
                      kind: "error",
                      text: "Clipboard blocked — select and copy the card text below.",
                    });
                  }
                }}
              >
                Copy WhatsApp Card
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-[#0b1018] p-4 font-sans text-xs leading-relaxed text-slate-200">
              {report.whatsappCard}
            </pre>
          </section>

          {/* Produck Discovery Log (Open by default) */}
          <section className="rounded-xl border border-slate-800 bg-[#121a26]/90 p-5">
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-sky-300">
              Produck Dynamic Route Discovery (<code className="lowercase">POST /api/v1/search</code>)
            </h2>
            <div className="flex flex-wrap gap-2">
              {report.discovery.map((d, idx) => (
                <div
                  key={`${d.role}-${d.provider}-${idx}`}
                  className="rounded-lg border border-slate-700/80 bg-[#0b1018] px-3 py-2 font-mono text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="uppercase text-slate-400">{d.role}</span>
                    <span className="text-sky-300">{d.provider}</span>
                    <span className="text-slate-500">{d.latencyMs}ms</span>
                  </div>
                  <div className="mt-0.5 text-slate-200">
                    {d.discoveredRouteId ?? "no compatible route"}{" "}
                    <span className="text-slate-500">({d.candidateCount} candidates)</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reliability Trace Table (Open by default) */}
          <section className="rounded-xl border border-slate-800 bg-[#121a26]/90 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-slate-300">
                Reliability &amp; Failover Trace
              </h2>
              <span className="font-mono text-[11px] text-slate-400">
                {report.reliabilityTrace.length} events · {report.stats.retriesPerformed} retries ·{" "}
                {report.stats.fallbacksTriggered} fallbacks
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Phase</th>
                    <th className="py-2 pr-3">Provider</th>
                    <th className="py-2 pr-3">Attempt</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Latency</th>
                    <th className="py-2">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {report.reliabilityTrace.map((t) => (
                    <tr key={t.id} className="text-slate-200">
                      <td className="py-2 pr-3 uppercase text-slate-400">{t.role}</td>
                      <td className="py-2 pr-3">{t.phase}</td>
                      <td className="py-2 pr-3">
                        {t.fallbackFrom ? (
                          <span>
                            <span className="text-slate-500">{t.fallbackFrom}</span>
                            <span className="mx-1 text-amber-300">→</span>
                            <span className="text-sky-300">{t.provider}</span>
                          </span>
                        ) : (
                          t.provider
                        )}
                      </td>
                      <td className="py-2 pr-3">#{t.attempt}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[10px] ${statusPillClass(t.status)}`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-slate-400">{t.latencyMs}ms</td>
                      <td className="py-2 text-slate-300">{t.message || t.routeId || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Exhibits */}
          <section className="rounded-xl border border-slate-800 bg-[#121a26]/90 p-5">
            <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-slate-300">
              Numbered Exhibits ({report.exhibits.length})
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {report.exhibits.map((e) => (
                <article
                  key={e.id}
                  className="rounded-lg border border-slate-800 bg-[#0b1018] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-300">
                      {e.id}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                        STANCE_STYLE[e.stance] ?? STANCE_STYLE.NEUTRAL
                      }`}
                    >
                      {e.stance}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
                    {e.headline}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{e.summary}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 font-mono text-[10px] text-slate-400">
                    <span>
                      {e.role} · {e.provider} · {e.routeId}
                    </span>
                    {e.evidenceUrl && (
                      <a
                        className="text-sky-300 underline hover:text-sky-200"
                        href={e.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Source ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
