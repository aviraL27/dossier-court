export class Failure extends Error {
  constructor(readonly status: number | string) {
    super(String(status));
  }
}
type State = { failures: number; openUntil: number; probing: boolean };
export class Breaker {
  private states = new Map<string, State>();
  enter(provider: string) {
    const state = this.states.get(provider);
    if (!state?.openUntil) return "CLOSED";
    if (state.openUntil > Date.now() || state.probing)
      throw new Failure("CIRCUIT_OPEN");
    state.probing = true;
    return "HALF_OPEN";
  }
  success(provider: string) {
    this.states.delete(provider);
  }
  fail(provider: string) {
    const state = this.states.get(provider) ?? {
      failures: 0,
      openUntil: 0,
      probing: false,
    };
    if (++state.failures >= 2 || state.probing)
      state.openUntil = Date.now() + 30000;
    state.probing = false;
    this.states.set(provider, state);
    return state.openUntil ? "OPEN" : "CLOSED";
  }
}
export type Attempt = {
  attempt: number;
  status: number | string;
  latencyMs: number;
  circuit: string;
  backoffMs: number;
  message: string;
};
export async function resilient<T>(
  provider: string,
  breaker: Breaker,
  run: (signal: AbortSignal) => Promise<T>,
  log: (event: Attempt) => void,
) {
  for (let attempt = 1; ; attempt++) {
    const start = Date.now();
    let circuit = "CLOSED";
    try {
      circuit = breaker.enter(provider);
      const result = await run(AbortSignal.timeout(8000));
      breaker.success(provider);
      log({
        attempt,
        status: 200,
        circuit,
        latencyMs: Date.now() - start,
        backoffMs: 0,
        message: "Completed",
      });
      return result;
    } catch (error) {
      const status =
        error instanceof Failure
          ? error.status
          : error instanceof Error && /timeout|abort/i.test(error.name)
            ? "TIMEOUT"
            : "NETWORK_ERROR";
      const transient = [
        429,
        500,
        502,
        503,
        504,
        "TIMEOUT",
        "NETWORK_ERROR",
        "INJECTED_429",
        "INJECTED_TIMEOUT",
      ].includes(status);
      if (transient) circuit = breaker.fail(provider);
      else if (status === "CIRCUIT_OPEN") circuit = "OPEN";
      else breaker.success(provider);
      const backoffMs =
        transient && attempt < 3
          ? Math.round(250 * 2 ** (attempt - 1) * (0.5 + Math.random() / 2))
          : 0;
      log({
        attempt,
        status,
        circuit,
        latencyMs: Date.now() - start,
        backoffMs,
        message: String(status).startsWith("INJECTED")
          ? "Simulated " + status + " (Demo Fault Toggle)"
          : String(status),
      });
      if (!backoffMs) throw new Failure(status);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
}
