@AGENTS.md

# NEXORA AI — project instructions

NEXORA AI ("Intelligence, reimagined.") is an open-source AI assistant: a Next.js app, deployed on Vercel, that uses cloud inference (GroqCloud) in production and optionally Ollama locally. It never trains models. Read `docs/DEVELOPMENT_PLAN.md` first; it records the phase, verification status and decisions.

## Current priority

Phases 1–6 are complete. The site is live at https://nexora-ai-puce-two.vercel.app (Vercel project `notprats-projects/nexora-ai`; pushes to `main` deploy automatically). **Next: Phase 7, Agent Studio.**

## Commands

- `npm run dev`: dev server on 127.0.0.1:3000. Use `AI_PROVIDER=mock` for no model, `AI_PROVIDER=groq` + `GROQ_API_KEY` for cloud, or local Ollama.
- `npm run lint`, `npm run typecheck`, `npm test` (Vitest), `npm run test:e2e` (build + Playwright).
- `npm run check`: everything. Run it before declaring work done.
- Production kill switch: `node --env-file=.env.vercel-production scripts/demo-switch.mjs off|on|status`. Pull that file with `npx vercel env pull .env.vercel-production --environment=production`, and never put production values in `.env.local`.

## Architecture in one breath

`/` is the landing page and `/chat` the workspace. `app/api/chat/route.ts` calls `lib/ai/orchestration/chat.ts`, which runs: readiness gate → transport checks → zod → usage guard (`lib/security/usage-guard.ts`, Upstash) → layered system prompt → context window → `streamText`. Providers live in `lib/ai/providers/`. Branding is in `config/app.config.ts`, colours in `app/globals.css`, and the logo in `components/brand/logo.tsx`.

## Rules that must not be broken

- **Security is enforced in code, never by the model.** `platformPolicy()` is always prepended.
- **Provider, endpoint, model and keys come only from server env.** Never import `lib/env.ts`, `lib/ai/providers/*` or `lib/security/*` into client components.
- **Production fails closed.** Never add a fallback to local models, the mock, or "allow on error". Treat Redis timeouts as denials.
- **Never stream reasoning to the browser** (`sendReasoning: false`).
- **No fabricated functionality or claims.** No UI controls for features that don't exist. No fake stats or testimonials. Illustrative examples must be labelled.
- **No paid API calls in tests or CI.** Use the mock provider, or stub `fetch` for Groq.
- **Never log conversation content.** Never commit secrets. Commits use the GitHub noreply email.

## Must not be enabled without the owner's approval

Paid plans or upgrades, custom domains, web search, external integrations, code execution, persistent memory, multi-agent features, and raising the public limits above the provider's free tier.

## Conventions

- TypeScript strict, Next.js 16 App Router (`cacheComponents`: avoid `new Date()` in prerendered server components), AI SDK v7. Read `node_modules/next/dist/docs/` and `node_modules/ai/docs/` before using unfamiliar APIs.
- Tailwind v4 with theme tokens. Keep button text contrast at WCAG AA or better (use `--button-gradient`, not `--brand-gradient`, behind white text).
- Australian English in user-facing copy.
- Update `docs/DEVELOPMENT_PLAN.md` and `CHANGELOG.md` when finishing meaningful work.
