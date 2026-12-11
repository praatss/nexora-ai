# Architecture

NEXORA keeps a deliberately small architecture: one Next.js application with clear internal layers. There are no microservices, message brokers or background workers.

## Request flow

```
┌──────────────────────── Browser ────────────────────────┐
│ components/layout/chat-app.tsx   sidebar, theme, layout │
│ components/chat/chat-session.tsx useChat() (AI SDK UI)  │
│ lib/storage/*                    localStorage history   │
└───────────────┬────────────────────────▲────────────────┘
                │ POST /api/chat         │ UI message stream (SSE)
                ▼                        │
┌──────────────────────── Server (Next.js route handlers) ──────────────────┐
│ app/api/chat/route.ts  →  lib/ai/orchestration/chat.ts                    │
│   1. fail closed if APP_MODE=hosted                                       │
│   2. size limit + zod validation (lib/validation/chat.ts)                 │
│   3. text-only user/assistant turns; reject client "system" messages      │
│   4. select agent profile (lib/ai/agents/profiles.ts)                     │
│   5. build system prompt: platform policy → runtime context → agent       │
│   6. trim history to limits (lib/ai/context.ts)                           │
│   7. streamText() with token cap, timeout, user-abort signal              │
│   8. stream text only (reasoning dropped); map errors to safe messages    │
│                                                                           │
│ app/api/health/route.ts → provider info (no URLs/keys) + Ollama probe     │
└───────────────┬───────────────────────────────────────────────────────────┘
                ▼
┌──────────── Provider layer (lib/ai/providers, server-only) ───────────────┐
│ ollama            → @ai-sdk/openai-compatible → OLLAMA_BASE_URL/v1        │
│ openai-compatible → hosted endpoint + key from env (untested live)        │
│ mock              → deterministic, labelled, APP_MODE=local only          │
└───────────────────────────────────────────────────────────────────────────┘
```

## Layers and where they live

| Layer | Responsibility | Code |
| --- | --- | --- |
| Presentation | Chat UI, history, theme, responsive layout | `app/page.tsx`, `app/layout.tsx`, `components/` |
| Application | Validation, limits, orchestration, streaming, errors | `app/api/*`, `lib/ai/orchestration/`, `lib/validation/`, `lib/ai/errors.ts` |
| Agent intelligence | Profiles, layered system prompt, context window | `lib/ai/agents/`, `lib/ai/context.ts` |
| Model provider | Provider selection, capabilities, health | `lib/ai/providers/` |
| Data | Local conversation storage (Supabase in Milestone 4) | `lib/storage/` |
| Configuration | Validated server env, public branding | `lib/env.ts`, `config/app.config.ts` |
| Security | Enforced in each layer (see below) | — |

## Security boundaries

- **Server-only modules.** `lib/env.ts` and `lib/ai/providers/*` import `server-only`, so the build fails if a client component imports them. An E2E test confirms that no server config appears in the shipped HTML or JS.
- **The system prompt is server-built.** Platform policy always comes first and is the same for every agent. The client cannot send `system` messages.
- **No client-controlled endpoints.** Extra fields such as `baseURL` or `model` in the request body are ignored (this is tested).
- **Limits.** Request body ≤ 1 MB, input ≤ `CHAT_MAX_INPUT_CHARS`, history ≤ `CHAT_MAX_HISTORY_MESSAGES`/`CHAT_MAX_CONTEXT_CHARS`, output ≤ `AI_MAX_OUTPUT_TOKENS`, and the request times out after `AI_REQUEST_TIMEOUT_MS`. Stopping in the UI aborts generation on the server.
- **Safe errors.** Provider errors are mapped to fixed messages and never include URLs, keys or response bodies (this is tested).
- **Rendering.** Markdown is rendered by Streamdown, which uses `rehype-harden`. Raw HTML from the model isn't executed.
- **Headers.** `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, and a permissions policy.
- **Local binding.** The dev/prod servers and Ollama listen on 127.0.0.1 only.

## Data

In local mode, each conversation is stored as `nexora:conversation:<id>` in localStorage, alongside an index (`nexora:conversations`) and the theme preference. Nothing is stored on the server. Ollama processes prompts locally, and no data leaves the machine unless a hosted provider is configured.

## Extension points (planned)

- **Agents (Milestone 2):** profiles become validated JSON configs. The orchestrator already selects a profile by `agentId`.
- **Tools (Milestone 3):** a tool registry passed to `streamText({ tools, stopWhen })`, with permission checks in code before `execute`. See `TOOL_DEVELOPMENT.md`.
- **Accounts and storage (Milestone 4):** Supabase Auth and Postgres with row-level security replace localStorage behind the same conversation interface.
- **Knowledge (Milestone 5):** pgvector retrieval, run before the model call and filtered by user and workspace.
