# Deploying Dossier Court to Vercel

This guide deploys **Dossier Court** (`aviraL27/dossier-court`) on **Vercel Hobby (free tier)** with zero code changes required.

---

## 1. Import from GitHub (Recommended)

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Select the repository **`aviraL27/dossier-court`**.
3. Keep the auto-detected settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build` *(default)*
   - **Output Directory:** `.next` *(default)*
   - **Install Command:** `npm install` *(default)*

---

## 2. Configure Environment Variables

Before clicking **Deploy**, add these variables under **Project Settings → Environment Variables** (select **Production**, **Preview**, and **Development**):

| Variable | Value | Required |
| --- | --- | --- |
| `PRODUCK_API_KEY` | Your Produck API key (from your local `.env`) | **Yes** |
| `PRODUCK_BASE_URL` | `https://agentic.tryproduck.com/api/v1` | **Yes** |
| `PRODUCK_MCP_URL` | `https://agentic.tryproduck.com/mcp` | **Yes** |
| `OPENROUTER_API_KEY` | Optional — verbatim entity-name extraction fallback | No |
| `OPENAI_API_KEY` | Optional — verbatim entity-name extraction fallback | No |

> **Security:** Never commit `.env` or paste API keys into tracked files.

---

## 3. Runtime & Function Timeout Notes

- `POST /api/trial` exports `maxDuration = 120` in `src/app/api/trial/route.ts`.
  - Ensure **Fluid Compute** is enabled (default for new Vercel projects) so long-running trials complete without hitting legacy 10s serverless timeouts.
- **In-memory caches & circuit breaker:**
  - Discovery (`15 min`) and successful execution (`10 min`) caches and the `Breaker` state live in process memory (`src/lib/produck/client.ts`).
  - On Vercel serverless, warm invocations reuse them, while cold starts begin with a fresh cache/circuit state. Trial-local fault injection (`Simulate Tavily 429 → Exa failover`) works identically on every invocation.

---

## 4. Deploy via Vercel CLI (Alternative)

If you prefer deploying from your terminal:

```powershell
npm i -g vercel
vercel login
vercel link
vercel env add PRODUCK_API_KEY production
vercel env add PRODUCK_BASE_URL production
vercel env add PRODUCK_MCP_URL production
vercel --prod
```

---

## 5. Post-Deploy Verification

Replace `<your-app>.vercel.app` with your live deployment URL:

1. **Produck connectivity probe:**
   ```powershell
   Invoke-RestMethod https://<your-app>.vercel.app/api/probe
   ```
   Expect `{ connected: true, providers: <count> }`.

2. **Fixtures endpoint:**
   ```powershell
   Invoke-RestMethod https://<your-app>.vercel.app/api/fixtures
   ```

3. **UI smoke test:**
   - Open `https://<your-app>.vercel.app`
   - Run **Guaranteed FX bot** with **Simulate Tavily 429 → Exa failover** enabled
   - Confirm verdict **`HIGH RISK`**, **Quant Reality Check** (`1,095% / yr`), **Reliability & Failover Trace** (`INJECTED_429` → `CIRCUIT_OPEN` → `tavily → exa`), and **Copy WhatsApp Card** all work cleanly.
