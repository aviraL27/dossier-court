import { z } from "zod";
import type { Fault } from "../court/intake";
import { Breaker, Failure, resilient, type Attempt } from "./resilience";

export type Role = "bailiff" | "quant" | "registrar" | "investigator";
export type Trace = Attempt & {
  id: string;
  role: Role;
  phase: "search" | "execute" | "fallback" | "cache";
  provider: string;
  routeId?: string;
  usedFallback: boolean;
  fallbackFrom?: string;
};
type Discovery = {
  role: Role;
  provider: string;
  query: string;
  discoveredRouteId?: string;
  candidateCount: number;
  candidateIds: string[];
  latencyMs: number;
};
const breaker = new Breaker();
const cache = new Map<string, { expires: number; value: unknown }>();
function save(key: string, value: unknown, ttl: number) {
  if (cache.size >= 400) cache.delete(cache.keys().next().value!);
  cache.set(key, { value, expires: Date.now() + ttl });
}
export async function request(
  path: string,
  signal: AbortSignal,
  body?: object,
) {
  const base =
    process.env.PRODUCK_BASE_URL || "https://agentic.tryproduck.com/api/v1";
  const key = process.env.PRODUCK_API_KEY;
  if (!key || new URL(base).origin !== "https://agentic.tryproduck.com")
    throw new Failure("CONFIGURATION");
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal,
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Failure(response.status);
  const text = await response.text();
  try {
    return JSON.parse(text.replaceAll(key, "[redacted]")) as unknown;
  } catch {
    throw new Failure("INVALID_RESPONSE");
  }
}
const searchSchema = z.object({
  candidates: z.array(
    z.object({
      routeId: z.string(),
      providerId: z.string(),
      path: z.string(),
      method: z.string(),
    }),
  ),
});
const envelope = z.object({ status: z.number(), body: z.unknown() });
export type Connector = {
  provider: string;
  query: string;
  path: string;
  method?: string;
  args: object;
};
export class Session {
  trace: Trace[] = [];
  discovery: Discovery[] = [];
  private simulated = new Breaker();
  constructor(readonly fault?: Fault) {}
  record(
    role: Role,
    provider: string,
    phase: Trace["phase"],
    extra: Partial<Trace> = {},
  ) {
    this.trace.push({
      id: crypto.randomUUID(),
      role,
      provider,
      phase,
      attempt: 1,
      status: "OK",
      circuit: "CLOSED",
      latencyMs: 0,
      backoffMs: 0,
      message: "",
      usedFallback: false,
      ...extra,
    });
  }
  async call<T>(
    role: Role,
    c: Connector,
    parse: (body: unknown) => T,
    fallbackFrom?: string,
  ) {
    const injected = this.fault?.failProviders.some((p) => p === c.provider);
    const meta = { usedFallback: !!fallbackFrom, fallbackFrom };
    if (fallbackFrom)
      this.record(role, c.provider, "fallback", {
        ...meta,
        message: "Trying alternate source",
      });
    const run = async <V>(
      phase: "search" | "execute",
      key: string,
      fn: (s: AbortSignal) => Promise<V>,
      routeId?: string,
    ): Promise<V> => {
      const hit = cache.get(key);
      const simulate = phase === "execute" && injected;
      if (!simulate && hit && hit.expires > Date.now()) {
        this.record(role, c.provider, "cache", {
          ...meta,
          routeId,
          message: phase + " cache hit",
        });
        return hit.value as V;
      }
      const value = await resilient(
        c.provider,
        simulate ? this.simulated : breaker,
        async (signal) => {
          if (simulate)
            throw new Failure(
              this.fault?.mode === "429" ? "INJECTED_429" : "INJECTED_TIMEOUT",
            );
          return fn(signal);
        },
        (e) => this.record(role, c.provider, phase, { ...meta, ...e, routeId }),
      );
      save(key, value, phase === "search" ? 900000 : 600000);
      return value;
    };
    const started = Date.now();
    const record: Discovery = {
      role,
      provider: c.provider,
      query: c.query,
      candidateCount: 0,
      candidateIds: [],
      latencyMs: 0,
    };
    this.discovery.push(record);
    try {
      const candidates = await run(
        "search",
        "search:" + c.provider + ":" + c.query,
        async (signal) => {
          const data = searchSchema.safeParse(
            await request("/search", signal, {
              provider: c.provider,
              query: c.query,
            }),
          );
          if (!data.success) throw new Failure("INVALID_DISCOVERY");
          return data.data.candidates;
        },
      );
      record.candidateIds = candidates.map((x) => x.routeId);
      record.candidateCount = candidates.length;
      record.discoveredRouteId = candidates.find(
        (x) =>
          x.providerId === c.provider &&
          x.path === c.path &&
          x.method === (c.method ?? "GET"),
      )?.routeId;
      if (!record.discoveredRouteId) throw new Failure("NO_COMPATIBLE_ROUTE");
    } finally {
      record.latencyMs = Date.now() - started;
    }
    const routeId = record.discoveredRouteId;
    const body = await run(
      "execute",
      routeId + JSON.stringify(c.args),
      async (signal) => {
        const result = envelope.safeParse(
          await request("/call", signal, { route_id: routeId, ...c.args }),
        );
        if (!result.success) throw new Failure("INVALID_RESPONSE");
        if (result.data.status < 200 || result.data.status >= 300)
          throw new Failure(result.data.status);
        parse(result.data.body);
        return { value: result.data.body, fetchedAt: new Date().toISOString() };
      },
      routeId,
    );
    return {
      provider: c.provider,
      routeId,
      body: parse(body.value),
      fetchedAt: body.fetchedAt,
    };
  }
}
