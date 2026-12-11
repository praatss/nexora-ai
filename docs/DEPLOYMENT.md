# Deployment

> **Not deployable yet.** With `APP_MODE=hosted`, the chat API deliberately returns 503. A public deployment needs authentication, persistent rate limiting and abuse protection first (Milestones 4 and 6). This document describes the intended path so the work is clear. **Nothing gets deployed without the owner's explicit approval.**

## Two operating modes

| | Local (works today) | Hosted (planned) |
| --- | --- | --- |
| App | `npm run dev` on 127.0.0.1 | Vercel (Next.js) |
| Model | Ollama on your computer | Hosted inference API (OpenAI-compatible, Ollama Cloud, etc.) |
| Data | Browser localStorage | Supabase Postgres + Auth + Storage, with row-level security |
| Cost | Free (your electricity) | Usage-based. See below |

**A hosted app cannot use the Ollama on your laptop.** `127.0.0.1` on Vercel is Vercel's own server, and exposing your laptop's Ollama to the internet would be unsafe. **GitHub Pages also can't host NEXORA**, because it only serves static files and can't run the server-side model integration.

## Steps when hosted mode is ready (Milestone 6)

1. **GitHub:** create the repository (private or public, the owner's choice), push, and confirm CI passes.
2. **Supabase:** create a project, run the migrations in `supabase/` (Milestone 4), enable row-level security, and configure the auth providers (email, GitHub OAuth) and redirect URLs (`https://<domain>/auth/callback`).
3. **Inference provider:** choose one, then set `AI_PROVIDER=openai-compatible`, `HOSTED_AI_BASE_URL`, `HOSTED_AI_MODEL` and `HOSTED_AI_API_KEY`. Set a spending cap in the provider's dashboard.
4. **Vercel:** import the repository and set the environment variables (server-only; nothing secret gets a `NEXT_PUBLIC_` prefix). Set `APP_MODE=hosted`.
5. **Rate limiting:** configure a persistent store (for example Upstash Redis), because in-memory counters don't work on serverless.
6. **Verify:** sign in, chat, confirm another account can't see your data, confirm limits trigger, and confirm no secrets appear in the browser bundle.
7. **Public demo:** only once everything above is verified, set `PUBLIC_DEMO_ENABLED=true` with conservative quotas.
8. **Rollback:** use Vercel's "Promote previous deployment" for code. Revert database migrations with down-migrations. The kill switch is `PUBLIC_DEMO_ENABLED=false` or `APP_MODE=local`.

## Services that may cost money

Free tiers change, so check each provider's current pricing before relying on it.

- **Vercel:** has a hobby tier. Commercial use and heavy traffic need a paid plan.
- **Supabase:** has a free tier with limits. Projects may pause when inactive.
- **Hosted model APIs:** pay per token. This is the main cost risk of a public demo. Always set provider-side budget limits.
- **Upstash or another Redis:** has a free tier with request limits.

## Self-hosting the model later

If you want a hosted NEXORA to use a model you run yourself, put the inference server behind authentication (an API key or mTLS) and TLS, on a machine built for it rather than your laptop. Point `HOSTED_AI_BASE_URL` at it. Never expose a raw Ollama port.
