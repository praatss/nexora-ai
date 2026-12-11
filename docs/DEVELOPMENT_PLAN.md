# Development plan, progress and decisions

This document is the project's memory: where we are, what's verified, and why things are the way they are. Update it whenever a meaningful piece of work lands.

## Current status

| | |
| --- | --- |
| **Current phase** | Phase 6 complete: NEXORA is live. Next: Phase 7, Agent Studio |
| **Last updated** | 12 December 2026 |
| **Production stack** | Vercel (Next.js) · GroqCloud `openai/gpt-oss-20b` · Upstash Redis rate limiting |
| **Local development** | Node 22+, optional Ollama, or `AI_PROVIDER=mock` |

## Phases

| Phase | Status |
| --- | --- |
| 1. Local foundation | ✅ Complete: streaming chat, Markdown/code/maths, history, themes, mobile, local Ollama |
| 2. Cloud migration | ✅ Complete: Groq provider; production refuses local, private and mock providers |
| 3. Premium product design | ✅ Complete: brand identity, landing page, About/Privacy/Terms, redesigned chat |
| 4. Public access protection | ✅ Complete: guest sessions, per-guest/IP/global limits, token budget, kill switch, fail-closed |
| 5. Open-source publication | ✅ Complete: https://github.com/praatss/nexora-ai (public, MIT, CI passing) |
| 6. Public deployment | ✅ Complete: https://nexora-ai-puce-two.vercel.app (Vercel + GroqCloud + Upstash, verified) |
| 7. Agent Studio | Not started |
| 8. Intelligent tools | Not started |
| 9. Cloud accounts and knowledge | Not started |
| 10. Advanced AI ecosystem | Not started |

## Deployment status

The current state is kept in [`DEPLOYMENT.md`](DEPLOYMENT.md#current-deployment), which records the live URL, the date it was verified and the smoke-test results.

## Verification record

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | ✅ |
| `npm test`: 63 Vitest tests. Covers config, providers, the production readiness gate, private-endpoint refusal, guest sessions, Groq streaming/401/429/400/timeout (fetch stubbed, no paid calls), the reasoning leak, same-origin checks, guest/IP/global limits, the token budget, concurrency, the kill switch, Redis failing closed, and cancellation releasing the guest lock | ✅ |
| `npm run test:e2e`: 19 Playwright tests (desktop and mobile) against the production build with the mock provider | ✅ |
| `npm run build` | ✅ |
| Secret scan of every commit, client-bundle scan and `npm audit` | ✅ no findings |

Earlier real-model results (Phase 1, local `qwen3:4b`): replies took 20–110 s, mostly hidden "thinking". That slowness is a large part of why production uses Groq with low reasoning effort.

## Decision log

| # | Decision | Why |
| --- | --- | --- |
| D1 | Built on `create-next-app` + AI SDK, not the Vercel Chatbot template. | The template needs Postgres, Redis, Blob and an auth server just to boot. |
| D2 | Ollama via `@ai-sdk/openai-compatible`. | First-party, and also works for Ollama Cloud. |
| D3 | Model reasoning is always dropped server-side (`sendReasoning: false`). | Private reasoning is never shown to users. |
| D4 | Conversation history lives in browser localStorage. | No database is needed for the public launch. Synced accounts come in Phase 9. |
| D5 | Hand-written Tailwind components; native `<dialog>` for settings. | The UI is small. The native dialog gives focus trapping and Escape handling with no dependency. |
| D6 | **GroqCloud `openai/gpt-oss-20b`** as the production model, with `reasoning_effort: low`. | Fast, Apache-2.0, a production (not preview) model on Groq's free tier. The Llama models on Groq are "contact sales", and the only Qwen is a preview model. |
| D7 | `@ai-sdk/groq` instead of the generic OpenAI-compatible adapter. | First-party. Supports `reasoningEffort` and parses Groq's separate reasoning channel. |
| D8 | **Production fails closed.** It requires a cloud provider, Redis, `SESSION_SECRET` and `PUBLIC_DEMO_ENABLED=true`. | A misconfiguration should mean "unavailable", never "unprotected" or "fake". |
| D9 | Limits are sized to Groq's free tier: 30 RPM, 1,000 RPD, 8K TPM and 200K TPD per organisation. Defaults are 6 requests/min and 300/day globally, plus a 180K estimated-token daily budget. Each request reserves `chars ÷ 4 + TOKEN_RESERVE_OUTPUT (800)`, calibrated from production logs (about 610 input and 25–760 output tokens per chat). | 8K tokens/min is the binding provider constraint. In practice the token budget allows about 120 short or about 50 long-context messages per day, so it binds before the 300-request cap. |
| D10 | `@upstash/ratelimit` timeouts are treated as **denials**. | The SDK allows requests through on timeout by default. |
| D11 | Guest identity is a random UUID cookie signed with HMAC; the IP comes from Vercel's `x-real-ip` (via `@vercel/functions`) only when running on Vercel. | Clients can't choose their identity. Forwarded headers aren't trusted elsewhere. |
| D12 | Production requires a same-origin `Origin` header on chat requests, and only `application/json` is accepted. | Stops other sites from spending the quota. |
| D13 | No provider retries in production (`maxRetries: 0`); function cap of 60 s. | Retrying a 429 burns quota. Groq replies in seconds. |
| D14 | The system prompt names the actual model and host, and forbids invented targets and deadlines. | `gpt-oss` otherwise tends to claim it's ChatGPT. Phase 1 testing showed invented "30%" targets. |
| D15 | Instant kill switch through a Redis key (`scripts/demo-switch.mjs`, run with production credentials from a separate env file), as well as the `PUBLIC_DEMO_ENABLED` env flag. | Lets the owner stop spending without a redeploy. |
| D16 | Commits are authored with the GitHub noreply address. | Keeps the owner's personal email out of the public history. |

## Known limitations

- Rate limiting is per guest cookie, per IP and global. A determined attacker who rotates IPs can still use up the **global** daily allowance. That denies service to others, but it can't cause unexpected charges while the Groq account stays on the free plan.
- The token budget is an *estimate* reserved before each request (calibrated against measured usage). Actual usage isn't reconciled afterwards. Daily capacity is about 120 short messages for all visitors combined, and windows reset at 00:00 UTC.
- Conversations don't sync between devices.
- The public site and the model can be wrong. Small models occasionally make date or arithmetic mistakes.
- If Groq changes its free-tier limits or retires `gpt-oss-20b`, update `AI_MODEL` and the limits.

## Next steps (Phase 7: Agent Studio)

1. Agent schema (zod): name, description, instructions, personality, temperature, tools allow-list and visibility.
2. Project & Operations Assistant as a second built-in agent, plus an agent selector in the composer.
3. Agent Studio UI: create, edit, duplicate, delete, a live test pane, and JSON import/export validated as untrusted data.
4. Server-side validation of client-sent agent configs. The platform policy is always prepended.
