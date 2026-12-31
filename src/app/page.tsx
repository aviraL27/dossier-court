"use client";

import { useEffect, useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";
import { SmoothScroll } from "../components/scene/SmoothScroll";
import { ScrollProgress } from "../components/scene/ScrollProgress";
import { CourtroomScene } from "../components/scene/CourtroomScene";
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
          // Keep default message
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

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        {/* Sticky Classical Glass Header */}
        <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <a
              href="#top"
              className="flex items-center gap-3 text-[var(--text)] transition hover:opacity-90"
            >
              <span className="flex h-8 w-8 items-center justify-center border border-[var(--accent)]/60 bg-[var(--accent-soft)] font-classical text-sm font-bold text-[var(--accent)]">
                Δ
              </span>
              <span className="font-classical text-sm font-semibold uppercase tracking-[0.22em]">
                Dossier Court
              </span>
            </a>

            <nav className="hidden items-center gap-7 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-secondary)] md:flex">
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
                href="#reliability"
                className="transition hover:text-[var(--accent)]"
              >
                Reliability
              </a>
            </nav>

            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] tabular-nums ${
                probe.state === "ok"
                  ? "border-[var(--verdict-safe)]/40 bg-[var(--verdict-safe)]/10 text-[var(--verdict-safe)]"
                  : probe.state === "down"
                    ? "border-[var(--verdict-risk)]/40 bg-[var(--verdict-risk)]/10 text-[var(--verdict-risk)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  probe.state === "ok"
                    ? "bg-[var(--verdict-safe)]"
                    : probe.state === "down"
                      ? "bg-[var(--verdict-risk)]"
                      : "animate-pulse bg-[var(--accent)]"
                }`}
              />
              {probe.state === "ok"
                ? `Produck Connected · ${probe.providers} APIs`
                : probe.state === "down"
                  ? "Produck Unavailable"
                  : "Checking Produck…"}
            </div>
          </div>
          <ScrollProgress />
        </header>

        {/* Full-Bleed Classical Greek Hero Stage (Hermes-style full-bleed art + overlapping app frame) */}
        <section
          id="top"
          className="relative overflow-hidden border-b border-[var(--border)]"
        >
          {/* Full-bleed Themis Statue Plate */}
          <img
            src="/images/themis-hero.jpg"
            alt="Classical obsidian and gold statue of Themis holding balanced scales"
            className="classical-filter pointer-events-none absolute inset-0 h-full w-full object-cover object-[72%_20%]"
          />
          {/* Atmospheric Engraving & Chiaroscuro Filters */}
          <div
            aria-hidden="true"
            className="engraving-scanlines pointer-events-none absolute inset-0 opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--bg-deep)] via-[var(--bg-deep)]/82 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-[var(--bg-deep)]/55"
          />

          <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-16 pb-28 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pt-24 lg:pb-36">
            <div className="reveal-up lg:col-span-7">
              <div className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.26em] text-[var(--accent)]">
                <span className="h-px w-8 bg-[var(--accent)]" />
                Quackathon 2026 · Open Track
              </div>

              <h1 className="font-poster gold-text mt-5 text-[clamp(3rem,7.2vw,5.6rem)] font-bold leading-[0.94]">
                Put Every Pitch
                <br />
                On Trial.
              </h1>

              <p className="font-classical mt-4 text-sm uppercase tracking-[0.2em] text-[var(--accent)]/90 sm:text-base">
                Themis · Autonomous Evidence Tribunal
              </p>

              <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-[var(--text-secondary)]">
                Paste a suspicious WhatsApp forward, guaranteed-return URL, or
                YouTube reel. Four parallel courtroom chambers cross-examine
                identity, market math, and live warnings through Produck&apos;s
                hosted MCP router.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#trial-desk"
                  className="inline-flex items-center gap-2 border border-[var(--accent)] bg-[var(--accent)] px-6 py-3 font-poster text-sm font-semibold tracking-[0.12em] text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)]"
                >
                  Enter Trial Chamber
                </a>
                <a
                  href="#reliability"
                  className="inline-flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg)]/55 px-6 py-3 font-poster text-sm font-medium tracking-[0.12em] text-[var(--text)] backdrop-blur-sm transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  View Failover Doctrine
                </a>
              </div>
            </div>

            {/* Subtle Floating 3D Astrolabe Seal Layered Beside Themis */}
            <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
              <div className="w-full max-w-[360px] opacity-90 drop-shadow-[0_0_40px_rgba(207,160,82,0.12)]">
                <CourtroomScene
                  verdictTone={verdictToTone(report?.verdict)}
                  isBusy={busy}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping Hermes-Style App Window: The Trial Desk */}
        <main className="relative z-20 mx-auto -mt-20 max-w-6xl space-y-8 px-4 pb-20 sm:px-6 lg:px-8">
          <section
            id="trial-desk"
            className="temple-frame corner-ticks p-6 shadow-[0_32px_90px_rgba(0,0,0,0.65)] sm:p-8"
          >
            {/* Window Top Bar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span className="font-classical text-xs uppercase tracking-[0.24em] text-[var(--accent)]">
                  Chamber Intake · Docket Filing
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                Live Discovery · 55 Seeded APIs
              </span>
            </div>

            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                void run();
              }}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="pitch"
                  className="font-poster text-sm tracking-[0.1em] text-[var(--text)]"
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
                      className="border border-[var(--border)] bg-[var(--bg-deep)]/80 px-3 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                className="w-full border border-[var(--border)] bg-[var(--bg-deep)]/95 p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                rows={4}
              />

              <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                    Demo Reliability Test
                  </span>
                  <select
                    className="border border-[var(--border)] bg-[var(--bg-deep)] px-3 py-2 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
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
                  className="inline-flex items-center justify-center border border-[var(--accent)] bg-[var(--accent)] px-7 py-3 font-poster text-sm font-semibold tracking-[0.16em] text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {busy ? "Convening Tribunal…" : "Run Trial"}
                </button>
              </div>
            </form>
          </section>

          {/* Distinct Status / Error Banner */}
          {notice && (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={`border px-4 py-3 text-sm ${
                notice.kind === "error"
                  ? "border-[var(--verdict-risk)]/45 bg-[var(--verdict-risk)]/10 text-[var(--text)]"
                  : "border-[var(--verdict-safe)]/45 bg-[var(--verdict-safe)]/10 text-[var(--text)]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Loading State */}
          {busy && (
            <section className="temple-frame p-6">
              <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
                <span className="h-2 w-2 animate-ping rounded-full bg-[var(--accent)]" />
                Discovering live routes via Produck /search &amp; executing four
                parallel chambers…
              </div>
            </section>
          )}

          {/* Live Trial Report (open by default) */}
          {report && (
            <TrialReportView
              report={report}
              onCopySuccess={(text) => setNotice({ kind: "success", text })}
              onCopyError={(text) => setNotice({ kind: "error", text })}
            />
          )}
        </main>

        {/* Classical Columns Feature Band + Reliability Doctrine + Temple Footer */}
        <EditorialSections />
      </div>
    </SmoothScroll>
  );
}
