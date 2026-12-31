import { request } from "../../../lib/produck/client";
export async function GET() {
  try {
    await request("/services", AbortSignal.timeout(8000));
    return Response.json(
      { connected: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { connected: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
