import { trialInput } from "../../../lib/court/intake";
import { trial } from "../../../lib/court/trial";
export const maxDuration = 120;
export async function POST(request: Request) {
  const input = trialInput.safeParse(await request.json().catch(() => null));
  if (!input.success)
    return Response.json(
      { error: "Provide 1–16,000 characters and a valid demo fault setting." },
      { status: 400 },
    );
  const { input: text, faultInjection } = input.data;
  return Response.json(await trial(text, faultInjection), {
    headers: { "Cache-Control": "no-store" },
  });
}
