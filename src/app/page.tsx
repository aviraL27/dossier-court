"use client";

import { useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";
import { SmoothScroll } from "../components/scene/SmoothScroll";
import { ScrollProgress } from "../components/scene/ScrollProgress";
import { TrialReportView } from "../components/dossier/TrialReportView";
import { EditorialSections } from "../components/dossier/EditorialSections";
import {
  PixelBadgeIcon,
  PixelMark,
  PixelScalesIcon,
} from "../components/pixel/PixelIcons";

type Notice = { kind: "error" | "success"; text: string } | null;

export default function Home() {
  const [input, setInput] = useState("");
  const [fault, setFault] = useState("");
  const [report, setReport] = useState<TrialReport>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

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

  return (
    <SmoothScroll>
      <div className="min-h-screen text-[var(--text)]">
        {/* Crisp White Pixel Header */}
        <header className="sticky top-0 z-40 border-b-2 border-[var(--ink-border)] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <a
              href="#top"
              className="flex items-center gap-2.5 text-[var(--text)] transition hover:opacity-85"
            >
              <PixelMark className="h-7 w-7" />
              <span className="font-pixel text-sm font-bold tracking-wide text-[var(--text)]">
                DOSSIER COURT
              </span>
            </a>

            <nav className="hidden items-center gap-7 text-sm font-semibold text-[var(--text-secondary)] md:flex">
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

            <a
              href="#trial-desk"
              className="pixel-btn px-4 py-2 text-[11px]"
            >
              Open Desk
            </a>
          </div>
          <ScrollProgress />
        </header>

        {/* andreas.vision-inspired Clean Asymmetric Pixel Hero */}
        <section
          id="top"
          className="mx-auto max-w-6xl px-4 pt-14 pb-14 sm:px-6 lg:px-8 lg:pt-20 lg:pb-20"
        >
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-block border-2 border-[var(--ink-border)] bg-[#dbeafe] px-3 py-1 font-pixel text-[10px] tracking-wider text-[var(--border-strong)] shadow-[2px_2px_0_#0f172a]">
                QUACKATHON 2026
              </div>

              <h1 className="mt-5 text-[clamp(2.5rem,5.4vw,4.6rem)] font-bold leading-[1.03] tracking-[-0.03em] text-[var(--text)]">
                Put every pitch on trial before it costs you.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Paste a forwarded investment pitch, webpage URL, or YouTube
                reel. Four live courtroom blocks verify entity identity, return
                math, and scam warnings with auditable failover.
              </p>

              <div className="mt-8">
                <a
                  href="#trial-desk"
                  className="pixel-btn min-h-[46px] px-6 py-3 text-xs"
                >
                  File A Pitch
                </a>
              </div>
            </div>

            {/* Clean White Voxel Preview Frame (zero raster images) */}
            <div className="lg:col-span-5">
              <div className="pixel-card overflow-hidden">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink-border)] bg-[#dbeafe] px-4 py-2">
                  <span className="font-pixel text-[10px] text-[var(--text)]">
                    TRIBUNAL.EXE
                  </span>
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 border border-[var(--ink-border)] bg-[#93c5fd]" />
                    <span className="h-2.5 w-2.5 border border-[var(--ink-border)] bg-[#60a5fa]" />
                    <span className="h-2.5 w-2.5 border border-[var(--ink-border)] bg-[#2563eb]" />
                  </div>
                </div>
                <div className="flex flex-col items-center bg-[#f6faff] px-6 py-8">
                  <PixelScalesIcon className="h-32 w-32" />
                  <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
                    {(
                      [
                        ["bailiff", "I. BAILIFF", "Intake"],
                        ["registrar", "II. REGISTRAR", "GLEIF LEI"],
                        ["quant", "III. QUANT", "Return Math"],
                        ["investigator", "IV. SEARCH", "Failover"],
                      ] as const
                    ).map(([kind, title, sub]) => (
                      <div
                        key={kind}
                        className="flex items-center gap-2.5 border-2 border-[var(--border)] bg-white p-2.5"
                      >
                        <PixelBadgeIcon kind={kind} className="h-6 w-6 shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate font-pixel text-[9px] text-[var(--text)]">
                            {title}
                          </div>
                          <div className="truncate font-mono text-[10px] text-[var(--muted)]">
                            {sub}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trial Desk Workspace */}
        <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 sm:px-6 lg:px-8">
          <section id="trial-desk" className="pixel-card p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--border)] pb-4">
              <div>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-[var(--text)]">
                  Trial Desk
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Submit a message, webpage URL, or YouTube link to run live
                  route discovery and cross-examination.
                </p>
              </div>
              <span className="border-2 border-[var(--border)] bg-[#dbeafe] px-2.5 py-1 font-pixel text-[10px] text-[var(--border-strong)]">
                LIVE SEARCH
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
                  className="text-sm font-semibold text-[var(--text)]"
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
                      className="pixel-btn-secondary px-3 py-1.5 text-xs font-medium"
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
                className="pixel-well w-full p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                rows={4}
              />

              <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span className="font-pixel text-[10px] uppercase text-[var(--muted)]">
                    Fault Test
                  </span>
                  <select
                    className="pixel-well px-3 py-2 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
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
                  className="pixel-btn min-h-[46px] px-7 py-2.5 text-xs"
                >
                  {busy ? "Scanning…" : "Run Trial"}
                </button>
              </div>
            </form>
          </section>

          {/* Distinct Status / Error Banner */}
          {notice && (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={`border-2 px-4 py-3 text-sm font-medium shadow-[3px_3px_0_#0f172a] ${
                notice.kind === "error"
                  ? "border-[var(--verdict-risk)] bg-[#fef2f2] text-[var(--verdict-risk)]"
                  : "border-[var(--verdict-safe)] bg-[#ecfdf5] text-[var(--verdict-safe)]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Blocky Loading Skeleton */}
          {busy && (
            <section className="pixel-card-blue p-6">
              <div className="flex items-center gap-3 font-pixel text-[11px] text-[var(--accent)]">
                <span className="inline-block h-3 w-3 animate-pulse border-2 border-[var(--ink-border)] bg-[var(--accent-light)]" />
                Running dynamic /search and 4 parallel chambers…
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse border-2 border-[var(--border)] bg-[var(--bg-deep)]"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Open-by-Default Trial Report */}
          {report && (
            <TrialReportView
              report={report}
              onCopySuccess={(text) => setNotice({ kind: "success", text })}
              onCopyError={(text) => setNotice({ kind: "error", text })}
            />
          )}
        </main>

        {/* Pixel Editorial Sections */}
        <EditorialSections />
      </div>
    </SmoothScroll>
  );
}
