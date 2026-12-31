import { fixtures } from "../../../lib/fixtures";
export function GET() {
  return Response.json(fixtures);
}
