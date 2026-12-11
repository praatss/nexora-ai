# Deployment

NEXORA's public site runs entirely in the cloud:

```
Visitor ──▶ Vercel (Next.js pages + /api/chat function)
                 │  validates, rate-limits (Upstash Redis), builds the prompt
                 ▼
            GroqCloud (openai/gpt-oss-20b) ──▶ streamed reply ──▶ visitor
```

Nothing in production touches the developer's computer, a local Ollama, localhost or a home network. Production configuration refuses local and private-network endpoints, and refuses the mock provider.

## Current deployment

| | |
| --- | --- |
| Live site | https://nexora-ai-puce-two.vercel.app (verified 12 December 2026) |
| Vercel project | `notprats-projects/nexora-ai`, connected to GitHub `main` |
| Repository | https://github.com/praatss/nexora-ai |
| Hosting | Vercel Hobby (free) |
| AI provider | GroqCloud, free plan, `openai/gpt-oss-20b` |
| Rate limiting | Upstash Redis, free plan (via the Vercel Marketplace) |

### Production verification (12 December 2026)

| Check | Result |
| --- | --- |
| `/`, `/chat`, `/about`, `/privacy`, `/terms`, icon and social image over HTTPS, with no login wall | ✅ all 200, HSTS and security headers present |
| `/api/health` with the demo disabled, then enabled | ✅ `disabled`, then `ready`. No secrets in the response |
| Real chat, `openai/gpt-oss-20b` on GroqCloud | ✅ first text in 0.5–1.5 s; a 4,000-character answer completed in about 1.6 s; no reasoning leaked; correct self-identification |
| Six quick messages from one guest | ✅ 5 answered, 6th refused with HTTP 429 and `retry-after` before reaching Groq |
| Kill switch (`demo:off` / `demo:on`) | ✅ 503 "switched off", then restored |
| Cross-origin POST / non-JSON POST | ✅ 403 / 415 |
| **Independence test:** local dev server and local Ollama stopped, then a production chat | ✅ answered (first text in 0.55 s). Inference runs on GroqCloud via Vercel; the developer's computer is not involved |
| Real browser, desktop and phone (Playwright against production) | ✅ landing, chat, streaming, theme switching; no console errors; no horizontal overflow on mobile |

The Mac was not physically switched off during testing. The architecture, though, has no dependency on it: no process, tunnel or endpoint on the computer is used in production.

## Deploy your own instance

### 1. Accounts (all have free tiers; check current terms)

- **GitHub:** fork or clone this repository.
- **Vercel** (https://vercel.com): the Hobby plan is free. It's meant for personal, non-commercial use. When usage limits are exceeded, the project is paused rather than charged.
- **GroqCloud** (https://console.groq.com): create an API key. The Free plan has per-model limits (for `gpt-oss-20b`: 30 requests/min, 1,000 requests/day, 8,000 tokens/min, 200,000 tokens/day). Billing only starts if you upgrade to the Developer plan and add a payment method.
- **Upstash Redis:** easiest through Vercel → Storage / Marketplace → *Upstash for Redis* → Free plan (500K commands/month). It injects the `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables automatically.

### 2. Create the Vercel project

1. Vercel → **Add New → Project** → import the GitHub repository. This installs the Vercel GitHub App for that repository.
2. The framework is detected as Next.js. Keep the defaults.
3. Add the **Upstash for Redis** integration to the project, choosing the Free plan.

### 3. Environment variables (Production scope)

| Variable | Value |
| --- | --- |
| `APP_MODE` | `production` |
| `AI_PROVIDER` | `groq` |
| `AI_MODEL` | `openai/gpt-oss-20b` |
| `GROQ_API_KEY` | your Groq key. Set it for **Production only**, so preview deployments can't spend quota |
| `SESSION_SECRET` | 32+ random characters (`openssl rand -base64 48`) |
| `PUBLIC_DEMO_ENABLED` | `true` when you're ready to open the chat |
| `TOKEN_RESERVE_OUTPUT` | `800` (typical output, measured; see "Real daily capacity") |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | added by the Upstash integration |

Optional: the `RATE_LIMIT_*` and `TOKEN_BUDGET_GLOBAL_PER_DAY` variables tune the limits (see `.env.example`).

Enter secrets in the Vercel dashboard, or with `npx vercel env add NAME production` in your own terminal. Never paste them into chats, issues or commits.

### 4. Deploy and verify

1. Push to `main`. Vercel builds and deploys automatically; pull requests get preview deployments.
2. Open the production domain (`https://<project>.vercel.app`) in a private window. You should see the site, not a Vercel login page.
3. Visit `/api/health`. It should report `"status":"ready"`.
4. Send a chat message, then confirm the request appears in Groq's usage dashboard.
5. Send several messages quickly. A friendly limit message should appear.

If chat says "isn't available right now", the readiness check failed. Check the function logs in Vercel; they name the missing variable, never its value.

### Preview deployments

Vercel protects preview URLs with Vercel Authentication by default. Because `GROQ_API_KEY` is scoped to Production only, previews fail closed ("isn't available") even if someone reaches them.

## Operating the public demo

| Task | How |
| --- | --- |
| Turn chat off instantly | `npx vercel env pull .env.vercel-production --environment=production`, then `node --env-file=.env.vercel-production scripts/demo-switch.mjs off` (`on` to restore, `status` to check). Delete the file afterwards; it's git-ignored but holds credentials |
| Turn chat off permanently | Set `PUBLIC_DEMO_ENABLED=false` in Vercel and redeploy |
| Change limits | Edit the `RATE_LIMIT_*`, `TOKEN_BUDGET_GLOBAL_PER_DAY` and `TOKEN_RESERVE_OUTPUT` variables, then redeploy |
| Check token usage | `npx vercel logs <production-url> --since 1h` and look for `[chat] usage` lines (counts only, never content) |
| Change the model | Edit `AI_MODEL` (check it's a *production* model on https://console.groq.com/docs/models), update `modelAttribution` in `config/app.config.ts`, then redeploy |
| View usage | Groq console → Usage; Upstash console → database metrics; Vercel → Usage |
| Roll back | Vercel → Deployments → pick a previous deployment → **Promote to Production** (or `npx vercel rollback`) |

## Costs and protections

- **Vercel Hobby:** free. If usage goes over, the project is paused, not billed.
- **Groq Free plan:** free. When a limit is hit, requests return HTTP 429, which NEXORA shows as "very busy, try again in a minute". There are no automatic charges unless the account is upgraded. If you do upgrade, set a spend limit in the Groq console.
- **Upstash Free:** 500K commands/month. A chat request uses roughly 10 commands, so even 300 requests/day (≈90K commands/month) stays well below that. Upstash doesn't document what happens if the free plan is exceeded; NEXORA treats Redis errors as "unavailable", never "unprotected".
- **NEXORA's own ceilings** apply before any provider call: per-guest (5/min, 20/day), per-IP (8/min, 40/day), global (6/min, 300/day) and an estimated 180K tokens/day.

### Real daily capacity (measured)

Production logs (token counts only) show that a typical chat uses about **610 input tokens** (mostly the system prompt) and **25–760 output tokens**, including about 5–11 reasoning tokens at low effort. Each request reserves `(system + context characters) ÷ 4 + TOKEN_RESERVE_OUTPUT (800)` against the 180K daily token budget:

| Conversation | Reserved per message | Messages per day (all visitors) |
| --- | --- | --- |
| Short, new conversation | ≈ 1,500 tokens | **≈ 120** |
| Long conversation (8,000 characters of history) | ≈ 3,500 tokens | **≈ 50** |

So the **token budget, not the 300-request cap, is the limit that applies in practice**. Daily windows reset at **00:00 UTC** (11:00 am Sydney time in summer). To serve more people, raise `TOKEN_BUDGET_GLOBAL_PER_DAY` towards Groq's free 200K/day, or move to a paid Groq plan with a spend limit (which needs your approval).

Nothing in this setup creates a recurring commitment or uses a paid plan. Check the providers' current terms before relying on them.
