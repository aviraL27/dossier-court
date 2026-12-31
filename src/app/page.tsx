"use client";

import { useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";
import { SmoothScroll } from "../components/scene/SmoothScroll";
import { ScrollProgress } from "../components/scene/ScrollProgress";
import { TrialReportView } from "../components/dossier/TrialReportView";
import { EditorialSections } from "../components/dossier/EditorialSections";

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
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        {/* Sticky Light-Mode Editorial Header (no status pill clutter) */}
        <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <a
              href="#top"
              className="flex items-center gap-2.5 text-[var(--text)] transition hover:opacity-80"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-[var(--accent)]/50 bg-[var(--accent-soft)] font-editorial text-sm font-semibold text-[var(--accent)]">
                D
              </span>
              <span className="font-editorial text-base font-medium tracking-tight">
                Dossier Court
              </span>
            </a>

            <nav className="hidden items-center gap-8 text-sm text-[var(--text-secondary)] md:flex">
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
                Chambers
              </a>
              <a
                href="#reliability"
                className="transition hover:text-[var(--text)]"
              >
                Reliability
              </a>
            </nav>

            <a
              href="#trial-desk"
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] active:translate-y-px"
            >
              Open Trial Desk
            </a>
          </div>
          <ScrollProgress />
        </header>

        {/* Asymmetric Light-Mode Hero (clean spatial separation, zero text over artwork) */}
        <section
          id="top"
          className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24"
        >
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="reveal-up lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                Quackathon · Evidence Tribunal
              </p>

              <h1 className="font-editorial mt-4 text-[clamp(2.6rem,5.2vw,4.5rem)] font-medium leading-[1.06] tracking-[-0.025em] text-[var(--text)]">
                Put every pitch on trial before it costs you.
              </h1>

              <p className="mt-6 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Paste a forwarded investment message, webpage URL, or YouTube
                reel. Four courtroom chambers cross-check legal identity,
                annualized return math, and live warnings with auditable
                fallbacks.
              </p>

              <div className="mt-8">
                <a
                  href="#trial-desk"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] active:translate-y-px"
                >
                  File a Pitch for Trial
                </a>
              </div>
            </div>

            <figure className="reveal-up lg:col-span-5">
              <div className="paper-shadow overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
                <div className="overflow-hidden rounded-md bg-[#110f0d]">
                  <img
                    src="/images/themis-hero.jpg"
                    alt="Sculpture of blindfolded Themis holding balanced brass scales"
                    className="archival-plate aspect-[4/3] w-full object-cover object-[76%_18%]"
                  />
                </div>
                <figcaption className="flex items-center justify-between px-2 pt-2.5 pb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  <span>Plate I · Themis</span>
                  <span>Obsidian &amp; Brass</span>
                </figcaption>
              </div>
            </figure>
          </div>
        </section>

        {/* Trial Desk Workspace */}
        <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 sm:px-6 lg:px-8">
          <div className="gold-rule" />

          <section
            id="trial-desk"
            className="paper-shadow rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
          >
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium tracking-[-0.02em] text-[var(--text)]">
                  Trial Desk
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Submit a message, webpage URL, or YouTube link to run live
                  route discovery and cross-examination.
                </p>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Live Discovery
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
                  className="text-sm font-medium text-[var(--text)]"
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
                      className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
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
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-deep)] p-4 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                rows={4}
              />

              <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Reliability Test
                  </span>
                  <select
                    className="rounded-md border border-[var(--border)] bg-[var(--bg-deep)] px-3 py-2 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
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
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {busy ? "Examining evidence…" : "Run Trial"}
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
                  ? "border-[var(--verdict-risk)]/35 bg-[var(--verdict-risk)]/8 text-[var(--verdict-risk)]"
                  : "border-[var(--verdict-safe)]/35 bg-[var(--verdict-safe)]/8 text-[var(--verdict-safe)]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Composed Skeleton Loading State */}
          {busy && (
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
                Discovering routes and examining four parallel courtroom
                chambers…
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg-deep)]"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Full Open-by-Default Trial Report */}
          {report && (
            <TrialReportView
              report={report}
              onCopySuccess={(text) => setNotice({ kind: "success", text })}
              onCopyError={(text) => setNotice({ kind: "error", text })}
            />
          )}
        </main>

        {/* Classical Light-Mode Editorial Sections */}
        <EditorialSections />
      </div>
    </SmoothScroll>
  );
}
