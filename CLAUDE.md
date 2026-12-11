@AGENTS.md

# NEXORA AI — project instructions

NEXORA AI ("One intelligence. Endless possibilities.") is a modular, open-source AI agent platform. It reuses open-weight models through Ollama and never trains models itself. The full product brief is summarised in `docs/DEVELOPMENT_PLAN.md`. Read that file first; it records the current milestone, progress and decisions.

## Current priority

Milestone 1 (local chatbot) is complete. **Next: Milestone 2, customisable agents.** That means an agent schema, agent selection, the Project & Operations Assistant, Agent Studio, import/export and persistence. Don't start later milestones before earlier ones are reliable.

## Commands

- `npm run dev`: dev server on 127.0.0.1:3000. Needs Ollama running and `ollama pull qwen3:4b`.
- `npm run lint`, `npm run typecheck`, `npm test` (Vitest), `npm run test:e2e` (build + Playwright).
- `npm run check`: everything. Run it before declaring work done.
- To test the UI without a model, set `AI_PROVIDER=mock` (local mode only; responses are labelled "not AI").

## Architecture in one breath

`app/api/chat/route.ts` calls `lib/ai/orchestration/chat.ts` (validate → agent → system prompt → context window → `streamText`). Providers live in `lib/ai/providers/` and are server-only. Agent profiles are in `lib/ai/agents/`. Branding is in `config/app.config.ts` and colours are tokens in `app/globals.css`. Conversations are kept client-side in localStorage (`lib/storage/`). The UI is in `components/`.

## Rules that must not be broken

- **Security is enforced in code, never by the model.** Platform policy (`platformPolicy()` in `lib/ai/agents/system-prompt.ts`) is always prepended and cannot be removed by agent or user instructions.
- **Provider endpoints, model IDs and keys come only from server env.** Never accept a URL or model endpoint from the client. Never import `lib/env.ts` or `lib/ai/providers/*` into client components. They're marked `server-only`.
- **Never stream model reasoning to the browser** (`sendReasoning: false`). Note: with `qwen3:4b`, disabling thinking makes it write its reasoning into the answer, so leave thinking on and drop the reasoning server-side.
- **No fabricated functionality.** Don't show UI controls for features that don't work. The mock provider must stay clearly labelled and refused outside `APP_MODE=local`.
- **Hosted mode fails closed** (503) until auth and persistent rate limiting exist.
- **No hidden model calls for trivial things.** For example, titles are derived deterministically.
- Validate every request body with zod and reject client-sent `system` messages.

## Must not be enabled automatically

Public demo or guest access, web search, external integrations, code execution, persistent memory, multi-agent orchestration, any deployment, and any push to GitHub. Each of these needs explicit approval from the owner.

## Conventions

- TypeScript strict, Next.js 16 App Router with `cacheComponents`. Read `node_modules/next/dist/docs/` before using unfamiliar Next APIs.
- AI SDK v7 (`ai`, `@ai-sdk/react`). Check `node_modules/ai/docs/` because the APIs differ from older versions.
- Tailwind v4 with theme tokens in `app/globals.css`. No component library; components are small and hand-written. Use Lucide icons.
- Australian English in user-facing copy.
- Tests: Vitest for logic and API (`tests/unit`), Playwright for UI (`tests/e2e`). Both use the mock provider and must never call paid APIs. Don't weaken tests to make them pass.
- Update `docs/DEVELOPMENT_PLAN.md` (progress and decisions) and `CHANGELOG.md` when you finish meaningful work.
