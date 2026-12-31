"use client";
import { useState } from "react";
import { fixtures } from "../lib/fixtures";
import type { TrialReport } from "../lib/court/trial";

export default function Home() {
  const [input, setInput] = useState(""),
    [fault, setFault] = useState(""),
    [report, setReport] = useState<TrialReport>(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function run() {
    setBusy(true);
    setReport(undefined);
    setMessage("");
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
      if (!response.ok)
        throw Error("Trial could not run. Check the input and try again.");
      setReport(await response.json());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Trial unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-6 py-12">
      <h1 className="font-serif text-5xl">Dossier Court</h1>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <label className="block" htmlFor="pitch">
          Pitch, webpage or YouTube link
        </label>
        <textarea
          id="pitch"
          required
          maxLength={16000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full rounded border border-slate-600 p-3"
          rows={4}
        />
        <div className="flex flex-wrap gap-2">
          {fixtures.map((f) => (
            <button
              type="button"
              className="rounded border border-slate-600 px-3 py-1"
              key={f.title}
              onClick={() => setInput(f.input)}
            >
              {f.title}
            </button>
          ))}
        </div>
        <label className="block">
          Demo reliability test{" "}
          <select
            className="bg-slate-800 p-2"
            value={fault}
            onChange={(e) => setFault(e.target.value)}
          >
            <option value="">Off</option>
            <option value="tavily">Simulate Tavily 429</option>
            <option value="companyenrich">
              Simulate CompanyEnrich timeout
            </option>
          </select>
        </label>
        <button
          disabled={busy || !input.trim()}
          className="rounded bg-amber-300 px-4 py-2 text-slate-950 disabled:opacity-50"
        >
          {busy ? "Checking evidence…" : "Run trial"}
        </button>
      </form>
      <p role="status">{message}</p>
      {report && (
        <section className="space-y-4 border-t border-slate-600 pt-5">
          <h2 className="text-2xl">
            {report.verdict} · {report.riskScore}/100
          </h2>
          {(
            [
              ["Prosecution", report.prosecutorBrief],
              ["Defense", report.defenseBrief],
            ] as const
          ).map(([title, lines]) => (
            <div key={title}>
              <h3 className="font-bold">{title}</h3>
              <ul>
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
          <details>
            <summary>Exhibits ({report.exhibits.length})</summary>
            {report.exhibits.map((e) => (
              <article key={e.id} className="py-2">
                <b>
                  {e.id} · {e.headline}
                </b>
                <p>{e.summary}</p>
                <small>
                  {e.role} · {e.provider} · {e.stance}
                </small>{" "}
                {e.evidenceUrl && (
                  <a className="underline" href={e.evidenceUrl}>
                    Source
                  </a>
                )}
              </article>
            ))}
          </details>
          <details>
            <summary>Market math and scoring</summary>
            <pre className="overflow-auto">
              {JSON.stringify(
                { math: report.quantAnalysis, factors: report.factors },
                null,
                2,
              )}
            </pre>
          </details>
          <details>
            <summary>Discovery and reliability trace</summary>
            <pre className="overflow-auto">
              {JSON.stringify(
                {
                  discovery: report.discovery,
                  trace: report.reliabilityTrace,
                  stats: report.stats,
                },
                null,
                2,
              )}
            </pre>
          </details>
          <pre className="whitespace-pre-wrap rounded bg-slate-800 p-4">
            {report.whatsappCard}
          </pre>
          <button
            className="underline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(report.whatsappCard);
                setMessage("Copied family card.");
              } catch {
                setMessage("Select and copy the card text above.");
              }
            }}
          >
            Copy WhatsApp card
          </button>
        </section>
      )}
    </main>
  );
}
