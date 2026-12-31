"use client";

import { useEffect, useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";
import { CourtroomScene } from "../components/scene/CourtroomScene";
import { SmoothScroll } from "../components/scene/SmoothScroll";
import { ScrollProgress } from "../components/scene/ScrollProgress";
import { TrialReportView } from "../components/dossier/TrialReportView";
import { EditorialSections } from "../components/dossier/EditorialSections";
import { verdictToTone } from "../components/dossier/utils";

type ProbeState =
  | { state: "loading" }
  | { state: "ok"; providers: number }
  | { state: "down" };

type Notice = { kind: "error" | "success"; text: string } | null;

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
        const data = (await res.json()) as {
          connected?: boolean;
          providers?: number;
        };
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

  const probeTokens =
    probe.state === "ok"
      ? {
          color: "var(--verdict-safe)",
          soft: "var(--verdict-safe-soft)",
          border: "var(--verdict-safe-border)",
          dot: "var(--verdict-safe)",
        }
      : probe.state === "down"
        ? {
            color: "var(--verdict-risk)",
            soft: "var(--verdict-risk-soft)",
            border: "var(--verdict-risk-border)",
            dot: "var(--verdict-risk)",
          }
        : {
            color: "var(--muted)",
            soft: "color-mix(in oklch, var(--surface-elevated) 80%, transparent)",
            border: "var(--border)",
            dot: "var(--muted)",
          };

  return (
    <SmoothScroll>
      {/* Top Hairline Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-[var(--text)] transition hover:opacity-90"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center border border-[var(--accent)]/60 font-display text-sm font-semibold text-[var(--accent)]"
            >
              D
            </span>
            <span className="font-display text-lg font-medium tracking-[-0.015em]">
              Dossier Court
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-xs font-medium tracking-[0.06em] text-[var(--text-secondary)] md:flex"
          >
            <a
              href="#trial-desk"
              className="transition hover:text-[var(--text)]"
            >
              Trial Desk
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-[var(--text)]"
            >
              How It Works
            </a>
            <a
              href="#reliability"
              className="transition hover:text-[var(--text)]"
            >
              Reliability
            </a>
          </nav>

          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] tabular-nums"
            style={{
              color: probeTokens.color,
              backgroundColor: probeTokens.soft,
              borderColor: probeTokens.border,
            }}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                probe.state === "loading" ? "animate-pulse" : ""
              }`}
              style={{ backgroundColor: probeTokens.dot }}
            />
            <span className="whitespace-nowrap">
              {probe.state === "ok"
                ? `Produck Connected · ${probe.providers} APIs`
                : probe.state === "down"
                  ? "Produck Unavailable"
                  : "Checking Produck…"}
            </span>
          </div>
        </div>
        <ScrollProgress className="h-[2px] w-full" />
      </header>

      <main
        id="top"
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        {/* Hero Band */}
        <section className="relative py-14 lg:py-20">
          <div
            aria-hidden="true"
            className="chambers-grid pointer-events-none absolute inset-x-[-2rem] inset-y-0 -z-10 opacity-70"
          />
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="reveal-up lg:col-span-7">
              <p className="eyebrow">
                Quackathon 2026 · Live Produck MCP Router
              </p>
              <h1 className="hero-title mt-4 font-display font-medium text-[var(--text)]">
                Put every pitch on trial before it costs you.
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)]">
                Paste any suspicious WhatsApp forward, guaranteed-return claim,
                company URL, or YouTube link. Four parallel courtroom roles
                verify it against live registries, market baselines, and web
                warnings—with full failover transparency.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#trial-desk"
                  className="inline-flex items-center justify-center rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)]"
                >
                  Open Trial Desk
                </a>
                <a
                  href="#reliability"
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]/60 hover:text-[var(--text)]"
                >
                  See Failover Trace
                  <span aria-hidden="true" className="text-[var(--accent)]">
                    ↓
                  </span>
                </a>
              </div>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[var(--border)] pt-6">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Roles
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[var(--text)]">
                    04
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Discovery
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-medium text-[var(--text)]">
                    Dynamic
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Failover
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-medium text-[var(--text)]">
                    Tavily → Exa
                  </dd>
                </div>
              </dl>
            </div>

            <div className="reveal-up reveal-delay-2 lg:col-span-5">
              <div className="relative mx-auto aspect-square w-full max-w-[420px]">
                <CourtroomScene
                  verdictTone={verdictToTone(report?.verdict)}
                  isBusy={busy}
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Trial Desk Intake Section */}
        <section
          id="trial-desk"
          className="scroll-mt-24 space-y-6 border-t border-[var(--border)] py-12 lg:py-16"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Trial Desk</p>
              <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
                Submit a claim for examination
              </h2>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
              Max 16,000 chars · Live MCP execution
            </p>
          </div>

          <div className="hairline-card p-5 sm:p-6">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void run();
              }}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label
                  className="text-sm font-medium text-[var(--text)]"
                  htmlFor="pitch"
                >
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
                      className="rounded-md border border-[var(--border)] bg-[var(--bg-deep)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent)]/70 hover:text-[var(--accent)]"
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
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-deep)] p-3.5 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
                rows={4}
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Demo Reliability Test
                  </span>
                  <select
                    className="rounded-md border border-[var(--border)] bg-[var(--bg-deep)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                    value={fault}
                    onChange={(e) => setFault(e.target.value)}
                  >
                    <option value="">Off (normal live run)</option>
                    <option value="tavily">
                      Simulate Tavily 429 → Exa failover
                    </option>
                    <option value="companyenrich">
                      Simulate CompanyEnrich timeout
                    </option>
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {busy && (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--accent-ink)]/30 border-t-[var(--accent-ink)]"
                    />
                  )}
                  {busy ? "Running live trial…" : "Run Trial"}
                </button>
              </div>
            </form>
          </div>

          {/* Distinct Error vs Success Banner */}
          {notice && (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className="rounded-lg border px-4 py-3 text-sm"
              style={
                notice.kind === "error"
                  ? {
                      color: "var(--verdict-risk)",
                      backgroundColor: "var(--verdict-risk-soft)",
                      borderColor: "var(--verdict-risk-border)",
                    }
                  : {
                      color: "var(--verdict-safe)",
                      backgroundColor: "var(--verdict-safe-soft)",
                      borderColor: "var(--verdict-safe-border)",
                    }
              }
            >
              {notice.text}
            </div>
          )}

          {/* Loading State */}
          {busy && (
            <div className="hairline-card p-6">
              <div className="flex items-center gap-3 text-sm text-[var(--accent)]">
                <span className="h-2 w-2 animate-ping rounded-full bg-[var(--accent)]" />
                <span>
                  Discovering live routes via Produck{" "}
                  <code className="font-mono text-xs">/search</code> and
                  executing parallel courtroom roles…
                </span>
              </div>
            </div>
          )}

          {/* Open-by-default Trial Report */}
          {report && (
            <TrialReportView
              report={report}
              onCopySuccess={(text) => setNotice({ kind: "success", text })}
              onCopyError={(text) => setNotice({ kind: "error", text })}
            />
          )}
        </section>

        {/* Editorial Protocol, Reliability & Footer */}
        <EditorialSections />
      </main>
    </SmoothScroll>
  );
}
