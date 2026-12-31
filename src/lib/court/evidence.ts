import { z } from "zod";
import { Session, type Role, type Connector } from "../produck/client";
import { Failure } from "../produck/resilience";

export const exhibitSchema = z.object({
  role: z.enum(["bailiff", "registrar", "quant", "investigator"]),
  provider: z.string(),
  routeId: z.string(),
  stance: z.enum([
    "PROSECUTION",
    "DEFENSE",
    "NEUTRAL",
    "UNVERIFIED",
    "DEGRADED",
  ]),
  headline: z.string(),
  summary: z.string(),
  evidenceUrl: z.httpUrl().optional(),
  fetchedAt: z.string(),
  signal: z.string().optional(),
  id: z.string().optional(),
});
export type Exhibit = z.infer<typeof exhibitSchema>;
export type Finding = Pick<
  Exhibit,
  "stance" | "headline" | "summary" | "signal" | "evidenceUrl"
>;
export function finding(
  headline: string,
  summary: string,
  stance: Finding["stance"] = "NEUTRAL",
  signal?: string,
  evidenceUrl?: string,
): Finding {
  return { stance, headline, summary, signal, evidenceUrl };
}
export function exhibit(
  role: Role,
  item: Finding,
  provider = "court",
  routeId = "local",
): Exhibit {
  return exhibitSchema.parse({
    ...item,
    role,
    provider,
    routeId,
    fetchedAt: new Date().toISOString(),
  });
}
export type Source = Connector & { read: (body: unknown) => Finding[] };
export function source(
  provider: string,
  query: string,
  path: string,
  args: object,
  read: Source["read"],
  method = "GET",
): Source {
  return { provider, query, path, args, read, method };
}
export async function chain(session: Session, role: Role, sources: Source[]) {
  const errors: Exhibit[] = [];
  for (const [i, s] of sources.entries()) {
    try {
      const result = await session.call(
        role,
        s,
        (body) => {
          try {
            return s.read(body);
          } catch {
            throw new Failure("UNUSABLE_DATA");
          }
        },
        sources[i - 1]?.provider,
      );
      return [
        ...errors,
        ...result.body.map((item) => ({
          ...exhibit(role, item, result.provider, result.routeId),
          fetchedAt: result.fetchedAt,
        })),
      ];
    } catch (error) {
      const route = session.discovery.findLast(
        (d) => d.role === role && d.provider === s.provider,
      )?.discoveredRouteId;
      const status = error instanceof Failure ? error.status : "UNUSABLE_DATA";
      if (
        (s.provider === "wikipedia" || s.provider === "defillama") &&
        status === 404
      ) {
        errors.push(
          exhibit(
            role,
            finding(
              s.provider === "wikipedia"
                ? "No Wikipedia entry"
                : "No DeFiLlama TVL record",
              s.provider === "wikipedia"
                ? "No matching Wikipedia summary found for this name (expected for obscure or newly created entities)."
                : "No matching protocol TVL found on DeFiLlama for this token slug.",
              "UNVERIFIED",
              "notFound",
            ),
            s.provider,
            route ?? "undiscovered",
          ),
        );
        continue;
      }
      if (
        (s.provider === "companyenrich" || s.provider === "apollo") &&
        status === 401
      ) {
        errors.push(
          exhibit(
            role,
            finding(
              "Enrichment key not connected",
              s.provider +
                " returned HTTP 401 (no provider credentials attached in Produck Connections); relying on GLEIF identity check.",
              "UNVERIFIED",
              "authNotConfigured",
            ),
            s.provider,
            route ?? "undiscovered",
          ),
        );
        continue;
      }
      errors.push(
        exhibit(
          role,
          finding(
            "Source unavailable",
            s.provider + " check ended with " + status + ".",
            "DEGRADED",
          ),
          s.provider,
          route ?? "undiscovered",
        ),
      );
    }
  }
  return errors;
}
