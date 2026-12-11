# Architecture

One Next.js application with clear internal layers. There are no microservices, queues or background workers.

## Request flow

```
┌──────────────────────── Browser ────────────────────────┐
│ /            landing page (static)                       │
│ /chat        chat workspace: useChat() + localStorage    │
│ /about /privacy /terms   information pages (static)      │
└───────────────┬────────────────────────▲────────────────┘
                │ POST /api/chat (JSON)  │ UI message stream (SSE)
                ▼                        │
┌────────────── Vercel function: lib/ai/orchestration/chat.ts ──────────────┐
│  1. production readiness gate (fail closed)        lib/security/production│
│  2. JSON content type + same-origin + body size                           │
│  3. zod validation; reject client "system" messages lib/validation/chat   │
│  4. guest session (signed cookie) + IP              lib/security/session  │
│  5. usage guard: kill switch → guest/IP limits → one-at-a-time lock →     │
│     global limits + token budget (Upstash Redis)   lib/security/usage-guard│
│  6. system prompt: platform policy → runtime context (date, model) → agent│
│  7. trim history (lib/ai/context.ts) → streamText() with token cap,       │
│     timeout, abort on Stop, no retries in production                      │
│  8. stream text only (reasoning dropped); safe error messages             │
└───────────────┬───────────────────────────────────────────────────────────┘
                ▼
┌──────────── Provider layer (lib/ai/providers, server-only) ───────────────┐
│ groq              → @ai-sdk/groq → api.groq.com           (production)    │
│ ollama            → local Ollama, or Ollama Cloud over https              │
│ openai-compatible → any hosted OpenAI-style API                           │
│ mock              → deterministic, labelled; APP_MODE=local only          │
└───────────────────────────────────────────────────────────────────────────┘
```

`GET /api/health` reports the mode, model and readiness. It never calls the AI provider or Redis, and never returns URLs or keys.

## Layers

| Layer | Code |
| --- | --- |
| Presentation | `app/` (pages), `components/site` (landing), `components/chat`, `components/layout`, `components/brand` |
| Application | `app/api/*`, `lib/ai/orchestration`, `lib/validation`, `lib/ai/errors.ts` |
| Agent intelligence | `lib/ai/agents` (profiles, layered system prompt), `lib/ai/context.ts` |
| Model provider | `lib/ai/providers` |
| Security | `lib/security` (production gate, network checks, sessions, usage guard) |
| Data | Browser localStorage (`lib/storage`) and Redis counters (no conversation content) |
| Configuration | `lib/env.ts` (server, validated), `config/app.config.ts` (public branding) |

## Security boundaries

- **Server-only modules.** `lib/env.ts`, `lib/ai/providers/*` and `lib/security/*` import `server-only`. Browser tests check that no server config appears in shipped HTML or JS.
- **The server picks the model and endpoint.** Extra request fields such as `model` and `baseURL` are ignored (this is tested). Production refuses local and private-network endpoints, and the mock provider.
- **Platform policy always comes first** in the system prompt, and agents can't remove it.
- **Fail closed.** A missing configuration, Redis error or Redis timeout all mean "unavailable", never "unprotected".
- **Limits** apply to input size, history, output tokens, duration (60 s), requests per guest, IP and globally, and estimated daily tokens.
- **Rendering.** Streamdown with `rehype-harden`. Raw HTML in model output isn't executed (this is tested).
- **Privacy.** Conversation content is never logged. Redis stores only counters keyed by guest ID and IP, and they expire within a day.
- **Headers.** `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a permissions policy.

## Extension points

- **Agents (Phase 7):** profiles become validated configs. The orchestrator already selects a profile by `agentId`.
- **Tools (Phase 8):** a registry passed to `streamText({ tools })`, with permissions checked in code. See `TOOL_DEVELOPMENT.md`.
- **Accounts and knowledge (Phase 9):** auth and a database replace localStorage behind the same conversation interface.
