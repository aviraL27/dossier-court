import { patternContext } from "./patterns";
import { enhance } from "./enhance";
import { Session, type Role } from "../produck/client";
import type { Fault } from "./intake";
import { exhibit, finding, type Exhibit } from "./evidence";
import { intake, market, registrar, investigate } from "./roles";
import { quantify } from "./quant";
import { assess, card } from "./verdict";

export async function trial(input: string, fault?: Fault) {
  const start = Date.now(),
    session = new Session(fault);
  const { claims: extracted, exhibits } = await intake(session, input);
  const claims = patternContext(await enhance(extracted));
  const roles: Role[] = ["registrar", "quant", "investigator"];
  const results = await Promise.allSettled([
    registrar(session, claims),
    market(session, claims),
    investigate(session, claims),
  ]);
  results.forEach((r, i) =>
    exhibits.push(
      ...(r.status === "fulfilled"
        ? r.value
        : [
            exhibit(
              roles[i],
              finding(
                "Role unavailable",
                "Evidence collection failed.",
                "DEGRADED",
              ),
            ),
          ]),
    ),
  );
  const quantAnalysis = quantify(claims);
  if (quantAnalysis.promisedAnnualSimplePct !== null) {
    const annual = quantAnalysis.promisedAnnualSimplePct;
    exhibits.push(
      exhibit(
        "quant",
        finding(
          "Promised annual return",
          annual.toLocaleString("en-US") +
            "% simple annual return. " +
            quantAnalysis.baselineLabel +
            ".",
          annual > 50 || (quantAnalysis.multipleVsBaseline ?? 0) > 5
            ? "PROSECUTION"
            : "NEUTRAL",
          "annual",
        ),
      ),
    );
  }
  const numbered: Exhibit[] = exhibits.map((e, i) => ({
    ...e,
    id: "Exhibit " + String.fromCharCode(65 + i),
  }));
  const decision = assess(claims, numbered, quantAnalysis);
  const trace = session.trace;
  return {
    trialId: crypto.randomUUID(),
    createdAt: new Date(start).toISOString(),
    claims,
    discovery: session.discovery,
    exhibits: numbered,
    quantAnalysis,
    ...decision,
    whatsappCard: card(claims, decision, numbered),
    reliabilityTrace: trace,
    stats: {
      totalCalls: trace.filter(
        (e) =>
          ["search", "execute"].includes(e.phase) &&
          e.status !== "CIRCUIT_OPEN" &&
          !String(e.status).startsWith("INJECTED"),
      ).length,
      fallbacksTriggered: trace.filter((e) => e.phase === "fallback").length,
      retriesPerformed: trace.filter(
        (e) => e.attempt > 1 && e.status !== "CIRCUIT_OPEN",
      ).length,
      degradedRoles: [
        ...new Set(
          numbered.filter((e) => e.stance === "DEGRADED").map((e) => e.role),
        ),
      ],
      durationMs: Date.now() - start,
    },
  };
}
export type TrialReport = Awaited<ReturnType<typeof trial>>;
