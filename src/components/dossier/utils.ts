import type { TrialReport } from "../../lib/court/trial";
import type { SceneVerdictTone } from "../scene/CourtroomScene";

export const ROLE_META = [
  { key: "bailiff", label: "Bailiff", desc: "Claim Intake" },
  { key: "registrar", label: "Registrar", desc: "Legal Entity" },
  { key: "quant", label: "Quant", desc: "Market Math" },
  { key: "investigator", label: "Investigator", desc: "Web & Warnings" },
] as const;

export const VERDICT_STYLE: Record<
  TrialReport["verdict"],
  {
    color: string;
    soft: string;
    border: string;
    barBg: string;
  }
> = {
  "HIGH RISK": {
    color: "var(--verdict-risk)",
    soft: "var(--verdict-risk-soft)",
    border: "var(--verdict-risk-border)",
    barBg: "var(--verdict-risk)",
  },
  SUSPICIOUS: {
    color: "var(--verdict-warn)",
    soft: "var(--verdict-warn-soft)",
    border: "var(--verdict-warn-border)",
    barBg: "var(--verdict-warn)",
  },
  INCONCLUSIVE: {
    color: "var(--text-secondary)",
    soft: "color-mix(in oklch, var(--text-secondary) 10%, transparent)",
    border: "var(--border-strong)",
    barBg: "var(--muted)",
  },
  "LIKELY LEGITIMATE": {
    color: "var(--verdict-safe)",
    soft: "var(--verdict-safe-soft)",
    border: "var(--verdict-safe-border)",
    barBg: "var(--verdict-safe)",
  },
};

export function verdictToTone(
  verdict: TrialReport["verdict"] | undefined,
): SceneVerdictTone {
  switch (verdict) {
    case "HIGH RISK":
      return "high-risk";
    case "SUSPICIOUS":
      return "suspicious";
    case "INCONCLUSIVE":
      return "inconclusive";
    case "LIKELY LEGITIMATE":
      return "legitimate";
    default:
      return "neutral";
  }
}

export function getStanceTokens(stance: string): {
  color: string;
  soft: string;
  border: string;
} {
  switch (stance) {
    case "PROSECUTION":
      return {
        color: "var(--verdict-risk)",
        soft: "var(--verdict-risk-soft)",
        border: "var(--verdict-risk-border)",
      };
    case "DEFENSE":
      return {
        color: "var(--verdict-safe)",
        soft: "var(--verdict-safe-soft)",
        border: "var(--verdict-safe-border)",
      };
    case "DEGRADED":
      return {
        color: "var(--verdict-degraded)",
        soft: "var(--verdict-degraded-soft)",
        border: "var(--verdict-degraded-border)",
      };
    case "UNVERIFIED":
      return {
        color: "var(--verdict-warn)",
        soft: "var(--verdict-warn-soft)",
        border: "var(--verdict-warn-border)",
      };
    case "FALLBACK":
      return {
        color: "var(--verdict-fallback)",
        soft: "var(--verdict-fallback-soft)",
        border: "var(--verdict-fallback-border)",
      };
    default:
      return {
        color: "var(--text-secondary)",
        soft: "color-mix(in oklch, var(--text-secondary) 8%, transparent)",
        border: "var(--border)",
      };
  }
}

export function getTraceStatusTokens(status: string | number): {
  color: string;
  soft: string;
  border: string;
} {
  if (
    status === "OK" ||
    (typeof status === "number" && status >= 200 && status < 300)
  ) {
    return {
      color: "var(--verdict-safe)",
      soft: "var(--verdict-safe-soft)",
      border: "var(--verdict-safe-border)",
    };
  }
  if (String(status).startsWith("INJECTED") || status === "CIRCUIT_OPEN") {
    return {
      color: "var(--verdict-risk)",
      soft: "var(--verdict-risk-soft)",
      border: "var(--verdict-risk-border)",
    };
  }
  if (status === 404 || status === 401 || status === "TIMEOUT") {
    return {
      color: "var(--verdict-warn)",
      soft: "var(--verdict-warn-soft)",
      border: "var(--verdict-warn-border)",
    };
  }
  return {
    color: "var(--text-secondary)",
    soft: "color-mix(in oklch, var(--text-secondary) 8%, transparent)",
    border: "var(--border)",
  };
}

export function formatPct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M%`;
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
}

export function successfulFallback(event: Pick<TrialReport["reliabilityTrace"][number], "usedFallback" | "phase" | "status">) {
  return event.usedFallback && event.phase === "execute" &&
    (event.status === "OK" || (typeof event.status === "number" && event.status >= 200 && event.status < 300));
}
