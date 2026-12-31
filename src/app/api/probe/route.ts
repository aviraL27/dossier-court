import { request } from "../../../lib/produck/client";
export async function GET() {
  try {
    const catalog = await request("/services", AbortSignal.timeout(8000));
    if (
      !catalog ||
      typeof catalog !== "object" ||
      !("services" in catalog) ||
      !Array.isArray(catalog.services)
    ) {
      throw Error("Invalid catalog");
    }
    return Response.json(
      { connected: true, providers: catalog.services.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { connected: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
