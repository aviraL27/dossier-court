import { loadEnvFile } from "node:process";
loadEnvFile(".env");
const base = process.env.PRODUCK_BASE_URL;
if (new URL(base).origin !== "https://agentic.tryproduck.com")
  throw Error("Unexpected Produck origin");
export async function request(path, body) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(18000),
    headers: {
      Authorization: "Bearer " + process.env.PRODUCK_API_KEY,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  const value = await response.json();
  return { status: response.status, value };
}
